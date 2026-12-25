-- Local demo only. Code: DENEM2. Management secret: 64 zero characters.
INSERT INTO quizzes (id, code, creator_name, title, welcome_message, avatar, management_hash, created_at, revision)
VALUES ('local-demo', 'DENEM2', 'Deniz', 'Beni ne kadar tanıyorsun?',
  'Hoş geldin! Bakalım beni ne kadar tanıyorsun.', 'yildiz',
  '60e05bd1b195af2f94112fa7197a5c88289058840ce7c6df9693756bc6250f55', '2026-12-01T12:00:00.000Z', 'local-seed')
ON CONFLICT DO NOTHING;

WITH seed(position, text) AS (VALUES
  (1, 'En sevdiğim tatlı hangisi?'),
  (2, 'Akşam dinlemek için hangi müzik türünü seçerim?'),
  (3, 'Beni en çok hangi mevsimin havası mutlu eder?'),
  (4, 'Bir film gecesinde hangi türe öncelik veririm?'),
  (5, 'En sevdiğim kahvaltılık hangisi?'),
  (6, 'Bir buket seçsem hangi çiçeği alırım?'),
  (7, 'Kıyafetlerimde en sık hangi rengi tercih ederim?'),
  (8, 'Bir kitapçıya girdiğimde önce hangi rafa giderim?'),
  (9, 'Bir şehirde beni en çok hangi manzara durdurup baktırır?'),
  (10, 'Yazın serinlemek için ne içmeyi seçerim?')
)
INSERT INTO questions (quiz_id, position, text, correct_option)
SELECT id, position, text, 1 FROM seed CROSS JOIN quizzes WHERE id = 'local-demo' AND revision = 'local-seed'
ON CONFLICT DO NOTHING;

WITH seed(question_position, position, text) AS (VALUES
  (1, 1, 'Sütlaç'),
  (1, 2, 'Profiterol'),
  (1, 3, 'Baklava'),
  (1, 4, 'Dondurma'),
  (2, 1, 'Türkçe pop'),
  (2, 2, 'Rock'),
  (2, 3, 'Caz'),
  (2, 4, 'Akustik'),
  (3, 1, 'İlkbahar'),
  (3, 2, 'Yaz'),
  (3, 3, 'Sonbahar'),
  (3, 4, 'Kış'),
  (4, 1, 'Komedi'),
  (4, 2, 'Bilim kurgu'),
  (4, 3, 'Gizem'),
  (4, 4, 'Animasyon'),
  (5, 1, 'Menemen'),
  (5, 2, 'Simit'),
  (5, 3, 'Peynirli börek'),
  (5, 4, 'Bal ve kaymak'),
  (6, 1, 'Papatya'),
  (6, 2, 'Lale'),
  (6, 3, 'Gül'),
  (6, 4, 'Ayçiçeği'),
  (7, 1, 'Siyah'),
  (7, 2, 'Lacivert'),
  (7, 3, 'Beyaz'),
  (7, 4, 'Toprak tonları'),
  (8, 1, 'Roman'),
  (8, 2, 'Öykü'),
  (8, 3, 'Çizgi roman'),
  (8, 4, 'Gezi'),
  (9, 1, 'Deniz kıyısı'),
  (9, 2, 'Tarihi sokaklar'),
  (9, 3, 'Dağ silueti'),
  (9, 4, 'Gece ışıkları'),
  (10, 1, 'Limonata'),
  (10, 2, 'Ayran'),
  (10, 3, 'Buzlu kahve'),
  (10, 4, 'Soğuk çay')
)
INSERT INTO question_options (quiz_id, question_position, position, text)
SELECT id, question_position, position, text FROM seed CROSS JOIN quizzes
WHERE id = 'local-demo' AND revision = 'local-seed'
ON CONFLICT DO NOTHING;
