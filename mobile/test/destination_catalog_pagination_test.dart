import 'dart:convert';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:smarttravel_mobile/core/network/api_client.dart';
import 'package:smarttravel_mobile/features/destination/presentation/providers/destination_provider.dart';

class CatalogAdapter implements HttpClientAdapter {
  final requests = <RequestOptions>[];
  bool failSecondPage = false;
  bool repeatPage = false;

  @override
  Future<ResponseBody> fetch(RequestOptions options, Stream<Uint8List>? requestStream,
      Future<void>? cancelFuture) async {
    requests.add(options);
    final page = options.queryParameters['page'] as int;
    if (failSecondPage && page == 1) {
      throw DioException(requestOptions: options, type: DioExceptionType.connectionError);
    }
    final start = repeatPage ? 0 : page * 100;
    final count = page == 2 ? 5 : 100;
    return ResponseBody.fromString(jsonEncode({
      'success': true,
      'data': {
        'items': List.generate(count, (i) => {'id': start + i + 1, 'name': 'Place ${start + i + 1}'}),
        'hasNext': repeatPage || page < 2,
      },
    }), 200, headers: {Headers.contentTypeHeader: [Headers.jsonContentType]});
  }

  @override
  void close({bool force = false}) {}
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  late ProviderContainer container;
  late CatalogAdapter adapter;
  setUp(() {
    FlutterSecureStorage.setMockInitialValues({});
    container = ProviderContainer();
    adapter = CatalogAdapter();
    container.read(dioProvider).httpClientAdapter = adapter;
  });
  tearDown(() => container.dispose());

  test('picker requests only one requested page with a trimmed search and size 24', () async {
    final result = await container.read(destinationRepositoryProvider).getDestinationPage(search: '  beach  ', page: 1);
    expect(result.hasNext, isTrue);
    expect(adapter.requests.length, 1);
    expect(adapter.requests.single.queryParameters, {'search': 'beach', 'page': 1, 'size': 24});
  });

  test('activity catalog includes places beyond 100 and retains the category on every page', () async {
    final items = await container.read(destinationRepositoryProvider).getDestinations(category: 'FOOD');
    expect(items.length, 205);
    expect(items.last.id, 205);
    expect(adapter.requests.map((r) => r.queryParameters['page']), [0, 1, 2]);
    expect(adapter.requests.every((r) => r.path == '/destinations/discover' &&
        r.queryParameters['category'] == 'FOOD' && r.queryParameters['size'] == 100), isTrue);
  });

  test('later page failure does not return a silently truncated catalog', () async {
    adapter.failSecondPage = true;
    await expectLater(container.read(destinationRepositoryProvider).getDestinations(),
        throwsA(isA<DioException>()));
  });

  test('repeated page with hasNext fails instead of looping forever', () async {
    adapter.repeatPage = true;
    await expectLater(container.read(destinationRepositoryProvider).getDestinations(),
        throwsA(isA<FormatException>()));
    expect(adapter.requests.length, 2);
  });
}
