import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:smarttravel_mobile/core/localization/app_language.dart';
import 'package:smarttravel_mobile/features/auth/data/repositories/auth_repository.dart';
import 'package:smarttravel_mobile/features/auth/presentation/screens/register_screen.dart';

class RegistrationAdapter implements HttpClientAdapter {
  int status = 409;
  DioExceptionType? failure;
  RequestOptions? sent;
  Object? body;

  @override
  Future<ResponseBody> fetch(RequestOptions options, Stream<Uint8List>? requestStream,
      Future<void>? cancelFuture) async {
    sent = options;
    if (failure != null) {
      throw DioException(requestOptions: options, type: failure!,
        message: 'PRIVATE_INTERNAL_ERROR', error: StateError('PRIVATE_INTERNAL_ERROR'));
    }
    return ResponseBody.fromString(jsonEncode(body ?? {
      'success': false, 'message': 'PRIVATE_INTERNAL_ERROR',
      'errors': {'password': 'PRIVATE_INTERNAL_ERROR'},
    }), status, headers: {Headers.contentTypeHeader: [Headers.jsonContentType]});
  }

  @override
  void close({bool force = false}) {}
}

class UnexpectedRegistrationRepository extends AuthRepository {
  UnexpectedRegistrationRepository(Dio dio) : super(dio, const FlutterSecureStorage());

  @override
  Future<Never> register(String email, String password, String fullName) async =>
      throw StateError('PRIVATE_INTERNAL_ERROR');
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  final english = (jsonDecode(File('../shared/translations/en.json').readAsStringSync()) as Map).cast<String, String>();
  late Dio dio;
  late RegistrationAdapter adapter;
  late AuthRepository repository;
  const fallback = 'Không thể đăng ký lúc này. Vui lòng thử lại sau.';
  const validation = 'Thông tin đăng ký chưa hợp lệ. Vui lòng kiểm tra lại.';
  const throttled = 'Bạn đã thử đăng ký quá nhiều lần. Vui lòng thử lại sau.';
  const timeout = 'Kết nối quá thời gian chờ. Vui lòng thử lại.';
  const offline = 'Không thể kết nối máy chủ. Vui lòng kiểm tra kết nối mạng.';
  const messages = {
    400: validation, 409: 'Email đã được sử dụng.', 422: validation, 429: throttled,
    401: fallback, 403: fallback, 500: fallback, 502: fallback, 503: fallback,
  };

  setUp(() {
    FlutterSecureStorage.setMockInitialValues({'jwt_token': 'existing-session'});
    dio = Dio(BaseOptions(baseUrl: 'http://fixture.invalid/api/v1'));
    adapter = RegistrationAdapter(); dio.httpClientAdapter = adapter;
    repository = AuthRepository(dio, const FlutterSecureStorage());
  });
  tearDown(() => dio.close(force: true));

  Future<String> errorMessage() async {
    try { await repository.register('new@example.test', 'StrongPass123!', 'Traveler'); }
    catch (error) { return error.toString().replaceFirst('Exception: ', ''); }
    fail('Expected registration to fail');
  }

  for (final entry in messages.entries) {
    test('registration maps HTTP ${entry.key} without echoing server errors', () async {
      adapter.status = entry.key;
      expect(await errorMessage(), entry.value);
      expect(await const FlutterSecureStorage().read(key: 'jwt_token'), 'existing-session');
      expect(adapter.sent?.path, '/auth/register');
    });
  }

  for (final entry in {
    DioExceptionType.connectionTimeout: timeout,
    DioExceptionType.sendTimeout: timeout,
    DioExceptionType.receiveTimeout: timeout,
    DioExceptionType.connectionError: offline,
    DioExceptionType.badCertificate: fallback,
    DioExceptionType.cancel: fallback,
    DioExceptionType.unknown: fallback,
  }.entries) {
    test('registration maps ${entry.key} without exception details', () async {
      adapter.failure = entry.key;
      expect(await errorMessage(), entry.value);
    });
  }

  test('malformed successful response produces a safe fallback', () async {
    adapter.status = 200; adapter.body = {'data': 'PRIVATE_INTERNAL_ERROR'};
    expect(await errorMessage(), fallback);
  });

  test('valid registration still returns the backend session', () async {
    adapter.status = 200;
    adapter.body = {'success': true, 'data': {'id': 1, 'email': 'new@example.test',
      'fullName': 'Traveler', 'role': 'ROLE_USER', 'token': 'new-token'}};
    final user = await repository.register('new@example.test', 'StrongPass123!', 'Traveler');
    expect(user.isAuthenticated, isTrue); expect(user.token, 'new-token');
  });

  Future<void> submit(WidgetTester tester, String language) async {
    await tester.pumpWidget(ProviderScope(overrides: [authRepositoryProvider.overrideWithValue(repository)],
      child: AppLanguage(language: language, english: english,
        child: const MaterialApp(home: RegisterScreen()))));
    final fields = find.byType(TextFormField);
    for (final (index, value) in [(0, 'Traveler'), (1, 'new@example.test'),
      (2, 'StrongPass123!'), (3, 'StrongPass123!')]) {
      await tester.ensureVisible(fields.at(index));
      await tester.enterText(fields.at(index), value);
    }
    final button = find.byType(FilledButton);
    await tester.ensureVisible(button); await tester.tap(button); await tester.pumpAndSettle();
  }

  for (final language in ['vi', 'en']) {
    testWidgets('registration error banner is safe in $language', (tester) async {
      await submit(tester, language);
      expect(find.text(language == 'vi' ? 'Email đã được sử dụng.' : 'This email is already in use.'), findsOneWidget);
      expect(find.textContaining('DioException'), findsNothing);
      expect(find.textContaining('PRIVATE_INTERNAL_ERROR'), findsNothing);
      expect(find.text('new@example.test'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });
  }

  testWidgets('unexpected provider errors are never rendered as technical text', (tester) async {
    repository = UnexpectedRegistrationRepository(dio);
    await submit(tester, 'en');
    expect(find.text('Cannot create an account right now. Please try again later.'), findsOneWidget);
    expect(find.textContaining('PRIVATE_INTERNAL_ERROR'), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('all registration failure messages have Vietnamese and English rendering', (tester) async {
    final values = {...messages.values, timeout, offline};
    for (final language in ['vi', 'en']) {
      await tester.pumpWidget(AppLanguage(language: language, english: english,
        child: MaterialApp(home: Scaffold(body: SingleChildScrollView(child: Column(children: [
          for (final value in values) AppText(value),
        ]))))));
      for (final value in values) {
        expect(english[value], isNotNull);
        expect(find.text(language == 'vi' ? value : english[value]!), findsOneWidget);
      }
    }
  });
}
