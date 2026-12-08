import 'package:flutter_test/flutter_test.dart';
import 'package:smarttravel_mobile/core/network/api_configuration.dart';

void main() {
  test('normalizes valid LAN, USB and HTTPS API URLs', () {
    for (final value in ['http://192.168.1.13:8080/api/v1', 'http://127.0.0.1:8080/api/v1', 'https://api.example.test/api/v1']) {
      expect(validateApiBaseUrl('$value/'), value);
    }
  });
  test('rejects wrong path, schemes, credentials and ambiguous URLs', () {
    for (final value in ['', '192.168.1.13:8080/api/v1', 'https://api.example.test',
      'ftp://api.example.test/api/v1', 'http://user:secret@host/api/v1',
      'https://host/api/v1?token=test', 'https://host/api/v1#fragment']) {
      expect(() => validateApiBaseUrl(value), throwsFormatException);
    }
  });
}
