import 'package:flutter/foundation.dart';

String validateApiBaseUrl(String value) {
  final uri = Uri.tryParse(value.trim());
  if (uri == null || !uri.hasAuthority || uri.host.isEmpty ||
      !{'http', 'https'}.contains(uri.scheme) || uri.userInfo.isNotEmpty ||
      uri.hasQuery || uri.hasFragment || uri.path.replaceAll(RegExp(r'/$'), '') != '/api/v1') {
    throw const FormatException('API_BASE_URL phải có dạng http(s)://host:port/api/v1, không chứa thông tin đăng nhập, query hoặc fragment.');
  }
  return uri.replace(path: '/api/v1').toString();
}

String resolveBaseUrl() {
  const configured = String.fromEnvironment('API_BASE_URL');
  if (configured.trim().isNotEmpty) return validateApiBaseUrl(configured);
  if (kReleaseMode) {
    throw const FormatException('Bản release thiếu API_BASE_URL. Hãy build lại với địa chỉ backend truy cập được từ thiết bị.');
  }
  return 'http://127.0.0.1:8080/api/v1';
}
