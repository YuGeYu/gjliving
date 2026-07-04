INSERT OR IGNORE INTO site_settings (key, value)
VALUES ('contact_url', 'https://qm.qq.com/q/zPe75N4XrU');

UPDATE messages
SET status = 'hidden'
WHERE status IN ('new', 'replied');
