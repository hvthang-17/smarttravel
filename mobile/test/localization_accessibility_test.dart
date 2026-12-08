import 'dart:convert';
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:smarttravel_mobile/core/localization/ui_language_provider.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:smarttravel_mobile/core/localization/app_language.dart';
import 'package:smarttravel_mobile/core/router/travel_navigation_bar.dart';
import 'package:smarttravel_mobile/core/theme/app_theme.dart';
import 'package:smarttravel_mobile/features/home/presentation/widgets/home_cta_banner.dart';
import 'package:smarttravel_mobile/features/home/presentation/widgets/home_destination_grid.dart';
import 'package:smarttravel_mobile/features/itinerary/data/models/itinerary_model.dart';
import 'package:smarttravel_mobile/features/itinerary/presentation/widgets/itinerary/itinerary_bottom_bar.dart';
import 'package:smarttravel_mobile/features/profile/presentation/providers/profile_trip_stats_provider.dart';
import 'package:smarttravel_mobile/features/profile/presentation/widgets/profile_stats_row.dart';

void main() {
  final english = Map<String, String>.from(
    jsonDecode(File('../shared/translations/en.json').readAsStringSync()) as Map,
  );

  testWidgets('shared dictionary is available through the packaged Flutter asset key', (tester) async {
    final bundled = await tester.runAsync(() async =>
      jsonDecode(await rootBundle.loadString('packages/smarttravel_shared/translations/en.json')) as Map);
    expect(bundled?['Tài khoản hoặc mật khẩu không đúng.'], 'Incorrect account or password.');
  });

  test('language selection persists and ignores unsupported languages', () async {
    FlutterSecureStorage.setMockInitialValues({});
    final container = ProviderContainer();
    addTearDown(container.dispose);
    final notifier = container.read(uiLanguageProvider.notifier);
    await notifier.select('en');
    expect(container.read(uiLanguageProvider), 'en');
    expect(await const FlutterSecureStorage().read(key: uiLanguageStorageKey), 'en');
    await notifier.select('fr');
    expect(container.read(uiLanguageProvider), 'en');
    final reopened = ProviderContainer(overrides: [initialUiLanguageProvider.overrideWithValue('en')]);
    addTearDown(reopened.dispose);
    expect(reopened.read(uiLanguageProvider), 'en');
  });

  testWidgets('English translates authentication, route warnings and dynamic prices', (tester) async {
    await tester.pumpWidget(AppLanguage(language: 'en', english: english,
      child: const MaterialApp(home: Scaffold(body: Column(children: [
        AppText('Tài khoản hoặc mật khẩu không đúng.'),
        AppText('Nếu email đủ điều kiện, bạn sẽ nhận được mã. Kiểm tra cả thư rác.'),
        AppText('Ngày 1 · Bãi biển Mỹ Khê chưa đủ giờ bắt đầu hoặc thời lượng để kiểm tra lịch.'),
        AppText('Từ 100.000 đ/khách'),
        AppText('Một số chặng dùng thời gian đi ước tính.'),
        AppText('T2–T6: Mở cả ngày'),
      ]))),
    ));
    expect(find.text('Incorrect account or password.'), findsOneWidget);
    expect(find.text('If the email is eligible, you will receive a code. Check your spam folder too.'), findsOneWidget);
    expect(find.text('Day 1 · Bãi biển Mỹ Khê needs a start time and duration to check the schedule.'), findsOneWidget);
    expect(find.text('From 100.000 VND/person'), findsOneWidget);
    expect(find.text('Some legs use estimated travel times.'), findsOneWidget);
    expect(find.text('Mon–Fri: Open all day'), findsOneWidget);
  });

  testWidgets('compact navigation keeps icons aligned and all tabs operable', (tester) async {
    tester.view.physicalSize = const Size(320, 680);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    var selection = 0;
    await tester.pumpWidget(MaterialApp(
      theme: AppTheme.lightTheme,
      builder: (context, child) => MediaQuery(
        data: MediaQuery.of(context).copyWith(textScaler: const TextScaler.linear(2)),
        child: child!,
      ),
      home: Scaffold(bottomNavigationBar: TravelNavigationBar(
        index: 0, onSelected: (index) => selection = index,
      )),
    ));
    final navigationBar = tester.widget<NavigationBar>(find.byType(NavigationBar));
    expect(navigationBar.labelBehavior, NavigationDestinationLabelBehavior.alwaysHide);
    expect(tester.getCenter(find.byIcon(Icons.explore)).dy,
      tester.getCenter(find.byIcon(Icons.add_location_alt_outlined)).dy);
    await tester.tap(find.byTooltip('Tạo chuyến đi'));
    expect(selection, 1);
    expect(tester.takeException(), isNull);
  });

  testWidgets('home planning action is keyboard accessible with large English text', (tester) async {
    tester.view.physicalSize = const Size(320, 680);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final router = GoRouter(routes: [
      GoRoute(path: '/', builder: (_, __) => const Scaffold(
        body: SingleChildScrollView(child: HomeCtaBanner()),
      )),
      GoRoute(path: '/trip-wizard', builder: (_, __) => const Scaffold(body: Text('Wizard route'))),
    ]);
    addTearDown(router.dispose);
    await tester.pumpWidget(AppLanguage(
      language: 'en', english: english,
      child: MaterialApp.router(
        theme: AppTheme.lightTheme,
        routerConfig: router,
        builder: (context, child) => MediaQuery(
          data: MediaQuery.of(context).copyWith(textScaler: const TextScaler.linear(2)),
          child: child!,
        ),
      ),
    ));
    await tester.pumpAndSettle();
    expect(find.text(english['Tạo lịch trình']!), findsOneWidget);
    expect(tester.getCenter(find.byType(FilledButton)).dx, 160);
    await tester.sendKeyEvent(LogicalKeyboardKey.tab);
    await tester.pump();
    await tester.sendKeyEvent(LogicalKeyboardKey.enter);
    await tester.pumpAndSettle();
    expect(find.text('Wizard route'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('profile metrics wrap and keep the long English label', (tester) async {
    tester.view.physicalSize = const Size(320, 680);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    await tester.pumpWidget(ProviderScope(
      overrides: [
        profileTripStatsProvider.overrideWith((ref) =>
            (total: 1234, completed: 987, destinations: 123456)),
      ],
      child: AppLanguage(
        language: 'en', english: english,
        child: MaterialApp(
          builder: (context, child) => MediaQuery(
            data: MediaQuery.of(context).copyWith(textScaler: const TextScaler.linear(2)),
            child: child!,
          ),
          home: const Scaffold(body: SingleChildScrollView(child: ProfileStatsRow())),
        ),
      ),
    ));
    await tester.pumpAndSettle();
    expect(find.text('Places in saved trips'), findsOneWidget);
    expect(find.text('123456'), findsOneWidget);
    expect(tester.getTopLeft(find.text('123456')).dy,
        greaterThan(tester.getTopLeft(find.text('1234')).dy));
    expect(tester.takeException(), isNull);
  });

  testWidgets('home grid reflows at compact, regular and wider widths', (tester) async {
    for (final (width, scale, columns) in [(320.0, 2.0, 1), (390.0, 1.0, 2), (600.0, 1.0, 3), (720.0, 1.0, 4)]) {
      await tester.pumpWidget(MaterialApp(
        builder: (context, child) => MediaQuery(
          data: MediaQuery.of(context).copyWith(textScaler: TextScaler.linear(scale)),
          child: child!,
        ),
        home: Scaffold(
          body: Center(
            child: SizedBox(
              width: width,
              child: CustomScrollView(slivers: [
                HomeDestinationGrid(
                  count: 4,
                  itemBuilder: (_, index) => Text('Place ${index + 1}'),
                ),
              ]),
            ),
          ),
        ),
      ));
      final grid = tester.widget<SliverGrid>(find.byType(SliverGrid));
      final delegate = grid.gridDelegate as SliverGridDelegateWithFixedCrossAxisCount;
      expect(delegate.crossAxisCount, columns);
      expect(tester.takeException(), isNull);
    }
  });

  testWidgets('changing language retains form input and falls back for untranslated content', (tester) async {
    final controller = TextEditingController();
    addTearDown(controller.dispose);
    Widget view(String language) => AppLanguage(
      language: language, english: english,
      child: MaterialApp(home: Scaffold(body: Column(children: [
        const AppText('Lưu thay đổi'),
        const AppText('Tên riêng chưa có bản dịch'),
        TextField(controller: controller),
      ]))),
    );
    await tester.pumpWidget(view('vi'));
    await tester.enterText(find.byType(TextField), 'Bản sửa chưa gửi');
    await tester.pumpWidget(view('en'));
    expect(find.text('Save changes'), findsOneWidget);
    expect(find.text('Tên riêng chưa có bản dịch'), findsOneWidget);
    expect(controller.text, 'Bản sửa chưa gửi');
    await tester.pumpWidget(view('vi'));
    expect(find.text('Lưu thay đổi'), findsOneWidget);
  });

  testWidgets('draft actions fit a small screen at 200 percent text size in both languages', (tester) async {
    tester.view.physicalSize = const Size(320, 800);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final trip = ItineraryResponseModel.fromJson({'id': 1, 'status': 'DRAFT', 'days': <dynamic>[]});
    for (final language in ['vi', 'en']) {
      await tester.pumpWidget(AppLanguage(language: language, english: english,
        child: MaterialApp(home: MediaQuery(
          data: const MediaQueryData(textScaler: TextScaler.linear(2)),
          child: Scaffold(bottomNavigationBar: ItineraryBottomBar(
            itinerary: trip, onItineraryUpdated: (_) {}, onSave: () {}, saving: false,
          )),
        )),
      ));
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
      for (final button in find.byWidgetPredicate((widget) => widget is ButtonStyleButton).evaluate()) {
        final box = button.renderObject as RenderBox;
        expect(box.size.height, greaterThanOrEqualTo(48));
      }
    }
  });
}
