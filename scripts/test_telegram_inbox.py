import sqlite3
import unittest

from telegram_inbox import Inbox, BotError


class InboxTest(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(':memory:')
        self.addCleanup(self.db.close)
        self.calls = []
        self.inbox = Inbox(self.db, -55, 444, self.call)

    def call(self, method, **params):
        self.calls.append((method, params))
        return {'message_id': 100 + len(self.calls)}

    def customer(self, uid, **content):
        self.inbox.handle({'message': {
            'message_id': 3, 'chat': {'id': uid, 'type': 'private'},
            'from': {'id': uid, 'first_name': 'Посетитель'}, **content,
        }})

    def staff(self, parent, group=-55, author=444, **extras):
        self.inbox.handle({'message': {
            'message_id': 42, 'chat': {'id': group, 'type': 'group'}, 'from': {'id': 87},
            'text': 'Добрый день!',
            'reply_to_message': {'message_id': parent, 'from': {'id': author}}, **extras,
        }})

    def test_do_not_import_old_conversations(self):
        self.customer(21, text='Старое сообщение', date=self.inbox.started - 1)
        self.assertFalse(self.calls)

    def test_start_is_private(self):
        self.customer(21, text='/start site')
        self.assertEqual(self.calls[0][1]['chat_id'], 21)
        self.assertEqual(self.db.execute('SELECT COUNT(*) FROM routes').fetchone()[0], 0)

    def test_independent_conversations_after_restart(self):
        self.customer(21, text='Вопрос первого клиента')
        self.customer(22, text='Вопрос второго клиента')
        self.assertEqual([x['chat_id'] for _, x in self.calls], [-55, -55])
        self.assertIn('Вопрос первого клиента', self.calls[0][1]['text'])
        self.inbox = Inbox(self.db, -55, 444, self.call)
        self.staff(102)
        self.staff(101)
        self.assertEqual([x['chat_id'] for _, x in self.calls[2:]], [22, 21])
        self.assertEqual(self.calls[-1], ('copyMessage', {
            'from_chat_id': -55, 'chat_id': 21, 'message_id': 42,
        }))
        self.assertNotIn('клиента', ''.join(self.db.iterdump()))

    def test_never_relay_general_discussion_or_unrelated_replies(self):
        self.customer(21, text='Здравствуйте')
        self.staff(101, group=-77)
        self.staff(101, author=15)
        self.staff(101, sender_chat={'id': -55})
        self.staff(987)  # A separate contact form submission.
        self.staff(101, reply_to_message={})
        self.staff(101, **{'from': {'id': 444, 'is_bot': True}})
        self.db.execute('UPDATE routes SET sent=0')
        self.staff(101)
        self.assertEqual(len(self.calls), 1)
        self.inbox.purge()
        self.assertEqual(self.db.execute('SELECT COUNT(*) FROM routes').fetchone()[0], 0)

    def test_attachments_can_be_answered_directly(self):
        self.customer(24, photo=[{'file_id': 'example'}])
        self.assertEqual(self.calls[-1][1]['reply_parameters'], {'message_id': 101})
        self.staff(102)
        self.assertEqual(self.calls[-1][1]['chat_id'], 24)

    def test_blocked_recipient_notifies_staff_only(self):
        self.customer(25, text='Вопрос')
        def blocked(method, **params):
            if params['chat_id'] == 25:
                raise BotError(403)
            return self.call(method, **params)
        self.inbox.api = blocked
        self.staff(101)
        self.assertEqual(self.calls[-1][1]['chat_id'], -55)
        self.assertIn('Не удалось', self.calls[-1][1]['text'])


if __name__ == '__main__':
    unittest.main()
