---
name: baga-devlog
description: Ghi nhật ký phát triển lên trang https://baga.vn/nhat-ky sau khi hoàn thành một thay đổi đáng kể (tính năng mới, sửa lỗi, cải tiến, đổi hạ tầng/triển khai, tài liệu) trong bất kỳ phần mềm nào chạy dưới *.baga.vn. Dùng khi vừa commit/đẩy/deploy xong một thay đổi mà người dùng cuối hoặc người vận hành nên biết; không dùng cho refactor nhỏ, đổi tên biến, sửa chính tả code.
---

# Ghi nhật ký phát triển baga.vn

Mỗi sản phẩm trên baga.vn có một dòng thời gian "Nhật ký phát triển". Skill này cho AI tự thêm mục vào đó khi làm xong việc, để người xem biết sản phẩm đang được cập nhật gì mà không phải đọc git log.

## Khi nào ghi

Ghi **sau khi** thay đổi đã hoàn thành và có ý nghĩa với người dùng hoặc người vận hành:

| Ghi | Không ghi |
|---|---|
| Thêm/bớt tính năng, màn hình, báo cáo | Refactor, đổi tên, format code |
| Sửa lỗi người dùng gặp được | Sửa test, sửa CI nội bộ |
| Cải thiện tốc độ, giao diện, độ ổn định | Commit dở dang, chưa chạy được |
| Đổi hạ tầng: chuyển DB, domain, cách triển khai | Cập nhật phụ thuộc không đổi hành vi |
| Cập nhật tài liệu hướng dẫn | Thử nghiệm bị hủy |

Gộp nhiều commit liên quan trong một lần làm việc thành **một** mục. Không ghi mỗi commit một mục.

## Quy trình

1. Xác định sản phẩm đang làm thuộc tên miền nào (ví dụ `hannom.baga.vn`). Nếu không chắc, chạy:
   ```
   scripts/devlog.sh products
   ```
   và chọn đúng `host`. Không đoán; nếu không có sản phẩm tương ứng thì **không ghi** và báo lại cho người dùng.
2. Xem các mục gần đây để tránh ghi trùng:
   ```
   scripts/devlog.sh recent hannom.baga.vn
   ```
3. Ghi mục mới:
   ```
   scripts/devlog.sh post hannom.baga.vn \
     --kind feature \
     --title "Tra cứu theo âm Hán Việt" \
     --body "Ô tìm kiếm giờ nhận cả chữ Hán lẫn phiên âm. Kết quả sắp theo độ khớp." \
     --version v1.4.0
   ```
   `--body` có thể bỏ và đưa nội dung qua stdin (`... post host --title ... < noidung.txt`).
4. Báo ngắn cho người dùng đã ghi mục nào (tiêu đề + sản phẩm).

`--kind` là một trong: `feature` (tính năng mới), `improve` (cải tiến), `fix` (sửa lỗi), `infra` (hạ tầng), `docs` (tài liệu), `update` (khác). `--version` và `--author` là tùy chọn (mặc định tác giả là "AI").

## Cách viết

- Tiếng Việt, giọng của người dùng cuối: nói **người dùng thấy gì thay đổi**, không nói file nào đổi.
- Tiêu đề ≤ 80 ký tự, dạng việc đã xong ("Thêm…", "Sửa lỗi…", "Chuyển…"). Nội dung 1–4 câu, tối đa 5000 ký tự.
- **Tuyệt đối không đưa vào**: mật khẩu, token, khóa API, chuỗi kết nối DB, địa chỉ IP nội bộ, đường dẫn máy chủ, tài khoản demo. Nhật ký chỉ hiện với người đã đăng nhập baga.vn, nhưng vẫn coi như tài liệu chia sẻ rộng: không đưa thông tin bí mật vào.
- Không bịa. Chỉ ghi những gì đã thực sự làm và đã kiểm tra chạy được.

## Cấu hình

Script đọc `DEVLOG_API_URL` và `DEVLOG_API_TOKEN` từ biến môi trường, hoặc từ file `~/.config/baga-devlog/env` (quyền 600, ngoài git). Không bao giờ in token ra màn hình, ghi vào repo hay đưa vào nhật ký. Nếu thiếu cấu hình hoặc API trả 401/503, **dừng và báo người dùng**, đừng tự tạo token mới hay đổi cấu hình máy chủ.

Nếu API không truy cập được (mất mạng, 5xx), báo người dùng và để lại nội dung định ghi trong câu trả lời để họ thêm tay ở `https://baga.vn/admin` → tab "Nhật ký phát triển".
