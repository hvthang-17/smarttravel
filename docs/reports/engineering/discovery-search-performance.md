# Đo và tối ưu discovery — 08/12/2026

[Mục lục báo cáo](../README.md) · [Trạng thái hiện tại](../../planning/requirements-status.md)

Đã đo riêng đường `/destinations/discover`, không dùng lại số 119 ms của catalog cũ. Discovery giữ tìm chuỗi con trên `name/name_en`, lọc ACTIVE/category/price, `id ASC` và Slice `size + 1` không count tổng. Mobile/API/DTO không đổi.

## Môi trường và cách đo

MySQL **9.2.0**, native Windows, instance loopback 13316 độc lập, schema `smarttravel_discovery_bench`. Dataset giả 20.000 địa điểm, 6 category ACTIVE, trạng thái địa điểm/giá NULL và khoảng giá xen kẽ, tên Việt/Anh và description khoảng 420 ký tự. Hai điểm hiếm nằm cuối catalog. Không đọc/ghi DB vận hành, không Docker/Linux hoặc dịch vụ ngoài.

JDBC chạy SQL tương đương truy vấn repository, fetch toàn bộ cột destination/category và tối đa 25 dòng (trang 24 + hasNext). Mỗi scenario chạy 6 lần, bỏ lần đầu rồi lấy median của 5 lần; đo toàn bộ truy vấn lấy bound, prefix và candidate khi dùng đường tối ưu. Bản cũ và mới so sánh chính xác danh sách ID trên từng scenario. Đây là SQL/JDBC warm-cache, **không phải HTTP p95/throughput, thời gian deserialize JPA/DTO/rating hoặc benchmark đồng thời**.

Counter là chênh lệch `Handler_read_key + Handler_read_next + Handler_read_rnd_next` của session. Counter bao gồm bước lấy bound/prefix; không đồng nghĩa toàn bộ rows examined vì FULLTEXT có xử lý postings nội bộ riêng. `EXPLAIN ANALYZE` ghi actual rows cho từng access path. [Log baseline](../evidence/discovery-search-2026-12-08-baseline.txt), [log tối ưu](../evidence/discovery-search-2026-12-08-optimized.txt), [kế hoạch prefilter](../evidence/discovery-search-2026-12-08-prefilters.txt) xác nhận dùng `ft_discovery_names` và `idx_discovery_requires_scan`.

## Kết quả cuối

| Scenario | Median cũ → mới (ms) | Handler reads cũ → mới |
| --- | --- | --- |
| Việt hiếm `hải đăng zxq` | 40,45 → 4,23 | 20.002 → 516 |
| Anh hiếm `orbitalquasar` | 35,78 → 3,47 | 20.002 → 517 |
| Không có kết quả `zznomatchq` | 36,76 → 2,27 | 20.001 → 514 |
| Việt phổ biến `biển`, trang đầu | 1,26 → 1,78 | 102 → 358 |
| Anh phổ biến `beach`, trang đầu | 0,98 → 1,29 | 102 → 358 |
| `beach`, CHECKIN, giá 30.000–70.000 | 0,96 → 1,73 | 33 → 338 |
| `beach`, page=20, offset=480 | 4,52 → 5,59 | 2.082 → 4.102 |
| `beach`, page=160, offset=3840 | 68,85 → 68,93 | 22.449 → 22.449 |
| Một ký tự `a` | 0,74 → 0,83 | 51 → 51 |

Kế hoạch cũ của query hiếm duyệt PRIMARY khoảng 20.000 dòng. Kế hoạch mới đọc prefix PRIMARY giới hạn 256 dòng, rồi candidate ngram cho 1–2 ID và kiểm tra lại substring. Chi phí bound/prefix giải thích khoảng 516–517 handler reads tổng. Thử nghiệm chỉ dùng ngram trước mọi truy vấn từng làm `beach` trang đầu tăng lên khoảng 40 ms; phương án đó đã bị loại. Phương án cuối giữ mức tăng nhỏ ở truy vấn phổ biến, đổi lại giảm đáng kể truy vấn hiếm/không có kết quả. Không khẳng định mọi query nhanh hơn.

## Triển khai và độ đúng

- `DestinationDiscoveryRead` đọc prefix theo ID khi search dài ít nhất 4 và offset ≤1024. Bound là ID thứ N (256–4096 ID), không giả định ID liên tục. Chỉ trả sớm nếu đủ `size + 1` kết quả theo đúng thứ tự; không cắt mất kết quả ngoài prefix khi chưa đủ.
- Nếu prefix không đủ, `DiscoverySubstringCandidates` thử ngram trên **cả name và name_en**, tối đa 256 candidate và kiểm tra lại `locate` gốc. Từ phổ biến, query ngắn, thiếu gram an toàn, ngram_token_size khác 2 hoặc nhiều dòng Unicode ngoại lệ đều fallback; không đổi substring thành tìm từ/prefix hoặc coi ký tự `%/_` là wildcard.
- Cột generated `discovery_requires_scan` và index tương ứng đưa tên có ký tự ngoài tập an toàn vào tập kiểm tra bổ sung. Không bỏ tên Unicode vì không có ASCII gram; khi không bảo đảm đầy đủ thì dùng query cũ. Bộ oracle so khớp cả Unicode/combining marks, metadata cập nhật và name_en NULL; description không trở thành trường tìm kiếm mới.
- Offset >1024 giữ query gốc để tránh thêm prefilter đắt trên trang sâu. **Phân trang sâu vẫn là giới hạn còn lại**, có thể cần cursor/keyset ở task đổi hợp đồng riêng. Không thay API page hiện tại hoặc tuyên bố mục này đạt mọi NFR.

Migration mới **V9__index_discovery_names.sql** thêm fulltext ngram `(name,name_en)`, generated flag và B-tree của flag; không sửa V1–V8 hoặc loại index catalog còn dùng. Stopword tắt khi tạo index và được phục hồi sau đó. Database test sau migration có 12 bảng ứng dụng/140 cột, không gồm flyway_schema_history. Không dùng con số cột của baseline lịch sử thay cấu trúc hiện tại.

V9 mới áp dụng cho chuỗi V1–V8 hiện hành đã gộp baseline. Tên V9/V10 trong báo cáo cũ về version catalog là lịch sử khác; DB từng chạy chuỗi đó cần đối chiếu riêng, không repair checksum mù. Restart backend sẽ chạy Flyway trên DB được cấu hình nếu baseline hợp lệ; ALTER/index build cần được xét trong thời gian bảo trì theo kích thước dữ liệu. Không reset DB hoặc áp dụng migration lên DB người dùng trong đợt này.

## Kiểm chứng

`mvn test`: **166 test, 0 failures, 0 errors, 0 skipped** trên MySQL test riêng cổng 13316/schema `smarttravel_test`, Flyway V1–V9. Bốn test mới đối chiếu IDs và hasNext với truy vấn gốc ở nhiều trang/giá/category, search tên Việt/Anh/ký tự đặc biệt, cập nhật bản Anh/NULL và fallback khi có hơn 256 dòng Unicode ngoại lệ. Hồi quy HTTP discovery/favorites và các luồng khác vẫn đạt. Log `.tmp-discovery-backend.log`, `.tmp-discovery-targeted.log`. Không cộng kết quả targeted vào số full suite; không dùng kết quả MySQL 9.2 thay nghiệm thu 8.4.

## Chạy lại phép đo

Chỉ dùng MySQL cô lập **127.0.0.1:13316** và schema benchmark riêng, không datasource ứng dụng. Tạo schema `smarttravel_discovery_bench` trống, nạp V1 bằng mysql client, rồi [fixture](../../../backend/scripts/discovery-benchmark.sql); không nạp seed V2–V8 vào fixture 20.000 dòng này. Chạy V9 trên schema benchmark trước lượt tối ưu. Script không tự tạo/xóa schema.

Từ `backend/`, tạo classpath bằng `mvn dependency:build-classpath -Dmdep.outputFile=target/discovery-classpath.txt`, rồi dùng Java 21 source launcher với classpath đó để chạy [DiscoverySearchBenchmark.java](../../../backend/scripts/DiscoverySearchBenchmark.java). Không truyền argument cho baseline; truyền `optimized` cho phương án mới. Script chỉ đọc schema benchmark cố định trên cổng 13316. Tài khoản lấy từ `SMARTTRAVEL_BENCH_USER`/`SMARTTRAVEL_BENCH_PASSWORD` (mặc định root không password chỉ dành cho instance test initialize-insecure). Không ghi credentials vào log/source. Kết quả số có thể thay đổi theo máy và dữ liệu; giữ toàn bộ chi phí prefix/candidate trong timing khi so sánh.
