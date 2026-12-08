import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:smarttravel_mobile/features/home/presentation/widgets/home_greeting.dart';
import 'package:smarttravel_mobile/features/weather/data/models/weather_model.dart';
import 'package:smarttravel_mobile/features/weather/data/repositories/weather_repository.dart';
import 'package:smarttravel_mobile/features/weather/presentation/providers/weather_provider.dart';
import 'package:smarttravel_mobile/features/weather/presentation/widgets/weather_pill.dart';
import 'package:smarttravel_mobile/features/weather/presentation/widgets/weather_detail_bottom_sheet.dart';

void main() {
  testWidgets('long greeting leaves room for the weather control on a narrow phone', (tester) async {
    tester.view.physicalSize = const Size(320, 680);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    const name = 'Nguyễn Hoàng Mạnh Trung Thành An Bình';
    await tester.pumpWidget(ProviderScope(
      overrides: [weatherProvider.overrideWith((ref) async => const WeatherData.unavailable())],
      child: MaterialApp(
        builder: (context, child) => MediaQuery(
          data: MediaQuery.of(context).copyWith(textScaler: const TextScaler.linear(2)),
          child: child!,
        ),
        home: const Scaffold(body: SingleChildScrollView(child: HomeGreeting(userName: name))),
      ),
    ));
    await tester.pumpAndSettle();
    final pill = find.byType(WeatherPill);
    expect(tester.getTopLeft(pill).dy - tester.getBottomLeft(find.text(name)).dy, 12);
    expect(tester.getTopRight(pill).dx, lessThanOrEqualTo(300));
    await tester.tap(find.text('Thời tiết chưa có dữ liệu'));
    await tester.pumpAndSettle();
    expect(find.text('Dự báo thời tiết'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  test('weather forwards timezone and locale and keeps stale model time', () async {
    final validAt = DateTime.now().toUtc().subtract(const Duration(hours: 1));
    final dio = Dio()..interceptors.add(InterceptorsWrapper(onRequest: (options, handler) {
      expect(options.queryParameters, {
        'timezone': 'Asia/Ho_Chi_Minh', 'locale': 'en', 'lat': 16.05, 'lon': 108.2,
      });
      handler.resolve(Response<Map<String, dynamic>>(requestOptions: options, data: {
        'data': {'validAt': validAt.toIso8601String(), 'status': 'STALE',
          'source': 'OPEN_METEO_MODEL', 'temperature': 26.0},
      }));
    }));
    final data = await WeatherRepository(dio).getDaNangWeather(lat: 16.05, lon: 108.2, locale: 'en');
    expect(data.validAt, validAt);
    expect(data.pillText, contains('Dữ liệu cũ'));
    expect(data.pillText, contains('26°C'));
    expect(WeatherData.fromJson({'temperature': 29.0, 'updatedAt': 'Vừa xong'}).temperature, isNull);
  });

  testWidgets('unavailable weather offers retry without showing a temperature', (tester) async {
    await tester.pumpWidget(ProviderScope(overrides: [
      weatherProvider.overrideWith((ref) async => const WeatherData.unavailable()),
    ], child: const MaterialApp(home: Scaffold(body: WeatherPill()))));
    await tester.pumpAndSettle();
    expect(find.text('Thời tiết chưa có dữ liệu'), findsOneWidget);
    await tester.tap(find.text('Thời tiết chưa có dữ liệu'));
    await tester.pumpAndSettle();
    expect(find.text('Chưa có dữ liệu thời tiết'), findsOneWidget);
    expect(find.textContaining('°C'), findsNothing);
    expect(find.text('Thử lại'), findsOneWidget);
  });

  testWidgets('forecast remains scrollable with a long location at 200 percent text', (tester) async {
    tester.view.physicalSize = const Size(320, 680);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final reading = WeatherData.fromJson({
      'source': 'OPEN_METEO_MODEL',
      'status': 'FRESH',
      'validAt': DateTime.now().toUtc().toIso8601String(),
      'temperature': 28,
      'cityName': 'Khu vực ven biển Đà Nẵng và bán đảo Sơn Trà',
      'condition': 'Có mưa rào nhẹ',
      'dailyForecast': [
        {'date': '2026-12-04', 'minTemp': 23, 'maxTemp': 28,
          'precipitationProbability': 65, 'weatherCode': 61, 'condition': 'Mưa rào'},
      ],
    });
    await tester.pumpWidget(ProviderScope(
      overrides: [weatherProvider.overrideWith((ref) async => reading)],
      child: MaterialApp(
        builder: (context, child) => MediaQuery(
          data: MediaQuery.of(context).copyWith(textScaler: const TextScaler.linear(2)),
          child: child!,
        ),
        home: Scaffold(body: WeatherDetailBottomSheet(weather: reading)),
      ),
    ));
    await tester.pumpAndSettle();
    expect(find.text('28°C'), findsOneWidget);
    final forecast = find.text('Khả năng mưa: 65%');
    await tester.scrollUntilVisible(forecast, 200);
    expect(forecast.hitTestable(), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
