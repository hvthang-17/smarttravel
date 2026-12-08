import 'package:dio/dio.dart';

class TripFailure implements Exception {
  const TripFailure(this.message);

  final String message;

  factory TripFailure.fromDio(DioException error, String fallback) {
    final status = error.response?.statusCode;
    if (status == 401) return const TripFailure('Vui lòng đăng nhập lại.');
    if (status == 403) return const TripFailure('Bạn không có quyền thực hiện thao tác này.');
    if (status == 404) return const TripFailure('Không tìm thấy dữ liệu. Hãy tải lại danh sách.');
    if (status == 400 || status == 422) {
      return const TripFailure('Kiểm tra lại các thông tin đã nhập rồi thử lại.');
    }
    if (status == 429 || (status != null && status >= 500)) {
      return const TripFailure('Máy chủ đang bận. Hãy thử lại sau.');
    }
    if (error.type == DioExceptionType.connectionTimeout ||
        error.type == DioExceptionType.receiveTimeout ||
        error.type == DioExceptionType.sendTimeout) {
      return const TripFailure('Kết nối chậm. Kiểm tra mạng rồi thử lại.');
    }
    if (error.type == DioExceptionType.connectionError) {
      return const TripFailure('Không có kết nối. Kiểm tra mạng rồi thử lại.');
    }
    return TripFailure(fallback);
  }

  @override
  String toString() => message;
}

String tripFailureText(Object error, String fallback) =>
    error is TripFailure ? error.message : fallback;
