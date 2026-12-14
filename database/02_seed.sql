USE dayview;
SET NAMES utf8mb4;
START TRANSACTION;
INSERT INTO categories (id, name) VALUES
  (1,'음식'), (2,'활동'), (3,'장소'), (4,'문화'), (5,'물건'),
  (6,'사람'), (7,'순간'), (8,'감정'), (9,'기타');

INSERT INTO emotion_tags (id, name) VALUES
  (1,'행복'), (2,'뿌듯'), (3,'평온'), (4,'피곤'), (5,'편안'),
  (6,'설렘'), (7,'즐거움'), (8,'슬픔'), (9,'짜증'), (10,'불안');
COMMIT;
