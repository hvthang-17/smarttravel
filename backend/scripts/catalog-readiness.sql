-- Read-only inventory. Run against the explicitly selected database; missing fields need editorial review.
SELECT c.code, d.status, COUNT(*) AS destinations,
       SUM(d.featured_reason IS NOT NULL) AS featured,
       SUM(d.price_min_vnd IS NULL AND d.price_max_vnd IS NULL) AS unknown_price,
       SUM(d.price_max_vnd IS NULL) AS missing_upper_price,
       SUM(d.opening_hours IS NULL) AS unknown_hours,
       SUM(d.visit_duration_minutes IS NULL) AS default_duration,
       SUM(d.name_en IS NULL OR d.description_en IS NULL) AS incomplete_english,
       SUM(d.google_rating IS NULL OR d.google_review_count IS NULL) AS incomplete_google
FROM destinations d JOIN categories c ON c.id = d.category_id
GROUP BY c.code, d.status ORDER BY c.code, d.status;

SELECT d.id, d.name, c.code, d.featured_reason, d.price_min_vnd, d.price_max_vnd,
       d.visit_duration_minutes, d.latitude, d.longitude
FROM destinations d JOIN categories c ON c.id = d.category_id
WHERE d.featured_reason IS NOT NULL
ORDER BY c.code, d.id;

SELECT d.id, d.name, c.code, d.status, c.status AS category_status
FROM destinations d JOIN categories c ON c.id = d.category_id
WHERE c.code NOT IN ('BEACH', 'FOOD', 'CULTURE', 'CHECKIN', 'CAFE', 'NIGHTLIFE')
   OR (d.status = 'ACTIVE' AND c.status <> 'ACTIVE')
   OR d.latitude IS NULL OR d.longitude IS NULL
   OR d.latitude NOT BETWEEN -90 AND 90 OR d.longitude NOT BETWEEN -180 AND 180
   OR d.price_min_vnd < 0 OR d.price_max_vnd < d.price_min_vnd;
