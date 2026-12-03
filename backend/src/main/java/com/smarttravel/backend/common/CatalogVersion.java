package com.smarttravel.backend.common;

public final class CatalogVersion {
    private CatalogVersion() {}

    public static void require(Long requested, Long current) {
        if (requested == null) throw new IllegalArgumentException("Thiếu version catalog; hãy tải lại dữ liệu trước khi sửa");
        if (!requested.equals(current)) {
            throw new ResourceConflictException("Dữ liệu catalog đã thay đổi. Bản sửa chưa được lưu; hãy đối chiếu với dữ liệu mới trước khi gửi lại");
        }
    }
}
