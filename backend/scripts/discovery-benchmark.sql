USE smarttravel_discovery_bench;
INSERT INTO categories(code,slug,name,icon,color_hex,display_order,status) VALUES
('BEACH','beach','Biển','beach','#0077B6',1,'ACTIVE'),('FOOD','food','Ẩm thực','food','#0077B6',2,'ACTIVE'),
('CULTURE','culture','Văn hóa','culture','#0077B6',3,'ACTIVE'),('CHECKIN','checkin','Check-in','photo','#0077B6',4,'ACTIVE'),
('CAFE','cafe','Cà phê','cafe','#0077B6',5,'ACTIVE'),('NIGHTLIFE','nightlife','Đêm','night','#0077B6',6,'ACTIVE');
SET SESSION cte_max_recursion_depth=25000;
INSERT INTO destinations(name,name_en,category_id,description,latitude,longitude,price_min_vnd,price_max_vnd,status)
WITH RECURSIVE seq(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM seq WHERE n<20000)
SELECT CASE WHEN n=19999 THEN 'Tháp Hải Đăng zxqrare' WHEN MOD(n,3)=0 THEN CONCAT('Bãi biển An Bình ',n) ELSE CONCAT('Địa điểm Đà Nẵng ',n) END,
CASE WHEN n=19998 THEN 'Orbitalquasar viewpoint' WHEN MOD(n,3)=0 THEN CONCAT('An Binh beach ',n) ELSE CONCAT('Da Nang place ',n) END,
MOD(n,6)+1,REPEAT('Visit reference data. ',20),16.05,108.20,
CASE WHEN MOD(n,10)=0 THEN NULL ELSE MOD(n,10)*10000 END,CASE WHEN MOD(n,11)=0 THEN NULL ELSE MOD(n,10)*10000+20000 END,
CASE WHEN MOD(n,17)=0 THEN 'INACTIVE' ELSE 'ACTIVE' END FROM seq;
ANALYZE TABLE destinations,categories;
SELECT COUNT(*),@@ngram_token_size,VERSION() FROM destinations;
