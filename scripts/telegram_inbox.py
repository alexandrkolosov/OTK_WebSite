"""Private Telegram conversations for the site's existing contact bot."""
import json
import os
import sqlite3
import time
import urllib.error
import urllib.request


MEDIA = ('photo', 'document', 'audio', 'video', 'voice', 'video_note', 'contact',
         'location', 'sticker', 'animation')
ROUTE_LIFETIME = 30 * 86400


class BotError(Exception):
    def __init__(self, status, delay=3):
        self.status = status
        self.delay = delay
        super().__init__(f'Telegram HTTP {status}')


def telegram(method, **params):
    url = 'https://api.telegram.org/bot' + os.environ['TELEGRAM_BOT_TOKEN'] + '/' + method
    req = urllib.request.Request(url, data=json.dumps(params).encode(),
                                 headers={'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=45) as response:
            data = json.load(response)
    except urllib.error.HTTPError as error:
        try:
            delay = json.load(error).get('parameters', {}).get('retry_after', 3)
        except (ValueError, OSError):
            delay = 3
        raise BotError(error.code, delay) from None
    except (OSError, ValueError):
        raise BotError(503) from None
    if not data.get('ok'):
        raise BotError(data.get('error_code', 503))
    return data['result']


class Inbox:
    def __init__(self, db, chat_id, bot_id, api):
        self.db = db
        self.group = int(chat_id)
        self.bot = bot_id
        self.api = api
        if self.group >= 0:
            raise ValueError("A private staff group is required")
        # Store only delivery IDs. Customer text stays in Telegram.
        db.executescript('''
          CREATE TABLE IF NOT EXISTS routes (
            staff_chat INTEGER, message INTEGER, client INTEGER, sent INTEGER,
            PRIMARY KEY (staff_chat, message)
          );
          CREATE TABLE IF NOT EXISTS cursor (slot INTEGER PRIMARY KEY, next_id INTEGER);
          CREATE TABLE IF NOT EXISTS activation (slot INTEGER PRIMARY KEY, started INTEGER);
          INSERT OR IGNORE INTO activation VALUES (1, unixepoch());
        ''')
        self.started = db.execute("SELECT started FROM activation WHERE slot=1").fetchone()[0]
        self.purge()

    def purge(self):
        with self.db:
            self.db.execute('DELETE FROM routes WHERE sent < ?', (time.time() - ROUTE_LIFETIME,))

    def offset(self):
        row = self.db.execute('SELECT next_id FROM cursor WHERE slot=1').fetchone()
        return row[0] if row else 0

    def send(self, destination, text):
        return self.api('sendMessage', chat_id=destination, text=text,
                        link_preview_options={'is_disabled': True})

    def link(self, message, client):
        with self.db:
            self.db.execute('INSERT INTO routes VALUES (?,?,?,?)',
                            (self.group, message, client, int(time.time())))

    def handle(self, update):
        msg = update.get('message') or {}
        chat, sender = msg.get('chat', {}), msg.get('from', {})
        if msg.get('date', self.started) < self.started:
            return
        if sender.get('is_bot') or not sender.get('id') or not msg.get('message_id'):
            return
        source = chat['id']
        text = msg.get('text') or ''
        if not text and not any(k in msg for k in MEDIA):
            return
        if chat.get('type') == 'private' and source == sender['id'] and source > 0:
            if text.split(' ', 1)[0] in ('/start', '/help'):
                self.send(source, 'Здравствуйте! Здесь можно задать вопрос ОТК или прислать запрос на расчёт. '
                          'Отправьте сообщение в этот чат. Его увидят сотрудники ОТК, ответ придёт сюда же.')
                return
            name = ' '.join((sender.get('first_name', ''), sender.get('last_name', ''))).strip()
            name = ' '.join(name.split())[:100] or 'Посетитель'
            handle = (' @' + sender['username']) if sender.get('username') else ''
            header = f'Сообщение в Telegram · {name}{handle}\nОтвет на это сообщение увидит клиент.'
            if text and len((header + text).encode("utf-16-le")) <= 8100:
                header += '\n\n' + text
                separate = False
            else:
                separate = True
            answer = self.send(self.group, header)
            self.link(answer['message_id'], source)
            if separate:
                copied = self.api('copyMessage', chat_id=self.group, from_chat_id=source,
                                  message_id=msg['message_id'], protect_content=True,
                                  reply_parameters={'message_id': answer['message_id']})
                self.link(copied['message_id'], source)
            return
        # Only explicit replies in our own closed group can leave it.
        if source != self.group or chat.get('type') not in ('group', 'supergroup'):
            return
        original = msg.get('reply_to_message') or {}
        if original.get('from', {}).get('id') != self.bot or msg.get('sender_chat'):
            return
        row = self.db.execute(
            'SELECT client FROM routes WHERE staff_chat=? AND message=? AND sent>=?',
            (source, original.get('message_id'), time.time() - ROUTE_LIFETIME),
        ).fetchone()
        if not row:
            return
        try:
            self.api('copyMessage', chat_id=row[0], from_chat_id=source, message_id=msg['message_id'])
        except BotError as error:
            if error.status not in (400,403):
                raise
            self.send(self.group, 'Не удалось доставить ответ. Проверьте, доступен ли диалог с клиентом.')


def main():
    db = sqlite3.connect(os.path.join(os.environ['STATE_DIRECTORY'], 'inbox.sqlite3'))
    me = telegram('getMe')
    if me['username'] != 'OTKTransSiteBot' or telegram('getWebhookInfo').get('url'):
        raise SystemExit('Bot identity or update mode changed')
    inbox = Inbox(db, os.environ['TELEGRAM_CHAT_ID'], me['id'], telegram)
    staff = telegram('getChat', chat_id=inbox.group)
    if staff['type'] not in ('group', 'supergroup') or staff.get('username'):
        raise SystemExit('Expected a private staff group')
    print('Telegram inbox ready', flush=True)
    purge_at = time.monotonic() + 3600
    while True:
        try:
            if time.monotonic() >= purge_at:
                inbox.purge()
                purge_at = time.monotonic() + 3600
            updates = telegram('getUpdates', offset=inbox.offset(), timeout=25,
                               allowed_updates=['message'], limit=20)
            for update in updates:
                try:
                    inbox.handle(update)
                except BotError as error:
                    if error.status not in (400,403):
                        raise
                    print('Undeliverable message', error.status, flush=True)
                with db:
                    db.execute('INSERT OR REPLACE INTO cursor VALUES (1,?)', (update['update_id']+1,))
        except BotError as error:
            print('Telegram unavailable', error.status, flush=True)
            time.sleep(max(3, error.delay))


if __name__ == '__main__':
    main()
