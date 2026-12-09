# Dữ liệu mẫu (xuất từ CSDL)

Mỗi bảng của CSDL `vinhlongtour` là một file CSV: dòng đầu là tên cột, mã hóa UTF-8 có BOM (mở thẳng bằng Excel không lỗi tiếng Việt). Ô trống là `NULL`.

Dữ liệu chụp từ CSDL chạy profile `dev` (dữ liệu demo + vài đơn thử) ngày 09/12/2026. Thư mục này **chỉ để xem / đưa vào báo cáo**: ứng dụng không đọc các file này, bảng do Flyway tạo (`backend/src/main/resources/db/migration`), dữ liệu demo do `DemoDataLoader.java` nạp.

Đã bỏ các cột nhạy cảm: `accounts.password_hash`, `accounts.google_sub`, `payments.raw_response`. Bảng `flyway_schema_history` (nội bộ Flyway) không xuất.

## Các nhóm bảng

| Nhóm | File |
|---|---|
| Tài khoản | `accounts` |
| Danh mục | `regions`, `destination_categories`, `destinations`, `destination_closed_days`, `amenities`, `tour_categories`, `passenger_types`, `pickup_points`, `surcharges`, `cancellation_policies`, `cancellation_policy_tiers` |
| Tour | `tours`, `tour_images`, `tour_regions`, `tour_amenities`, `tour_category_links`, `tour_surcharges` |
| Lịch trình | `itineraries`, `itinerary_days`, `itinerary_activities`, `saved_trips` |
| Đợt khởi hành | `departures`, `departure_prices`, `departure_pickups`, `departure_transfers` |
| Đặt tour | `bookings`, `booking_passengers`, `booking_surcharges`, `booking_status_history` |
| Thanh toán, hủy | `payments`, `refunds`, `cancellation_requests`, `cancellation_request_passengers` |
| Nội dung trang | `articles`, `site_settings`, `contact_messages` |

Quan hệ giữa các bảng xem sơ đồ ERD ở `docs/diagrams/`.

## Xuất lại khi dữ liệu thay đổi

Cần CSDL Docker đang chạy (`docker compose up -d`). Từ thư mục gốc dự án:

```bash
python data/export_csv.py data
```
