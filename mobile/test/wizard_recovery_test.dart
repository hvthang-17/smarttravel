import 'dart:convert';
import 'package:smarttravel_mobile/core/storage/wizard_draft_store.dart';
import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:smarttravel_mobile/core/network/api_client.dart';
import 'package:smarttravel_mobile/features/auth/presentation/providers/auth_provider.dart';
import 'package:smarttravel_mobile/features/itinerary/data/models/itinerary_model.dart';
import 'package:smarttravel_mobile/features/itinerary/presentation/screens/trip_wizard_screen.dart';
import 'session_expiry_test.dart' show SessionAdapter;
import 'trip_planning_test.dart' show PlanningRepository, loginForTrip;

class UnwritableDraftStore extends WizardDraftStore {
  UnwritableDraftStore()
      : super(const FlutterSecureStorage(), 'http://127.0.0.1:8080/api/v1');
  @override
  Future<void> save(
      int id, Map<String, dynamic> value, bool Function() active) async {
    throw StateError('Storage unavailable');
  }
}

Future<void> mountWizard(
    WidgetTester tester, ProviderContainer container) async {
  final router = GoRouter(routes: [
    GoRoute(path: '/', builder: (_, __) => const TripWizardScreen()),
    GoRoute(
        path: '/itineraries/:id',
        builder: (_, __) => const Scaffold(body: Text('Recovered trip'))),
  ]);
  addTearDown(router.dispose);
  await tester.pumpWidget(UncontrolledProviderScope(
      container: container, child: MaterialApp.router(routerConfig: router)));
  await tester
      .runAsync(() => Future<void>.delayed(const Duration(milliseconds: 50)));
  await tester.pumpAndSettle();
}

Future<void> tap(WidgetTester tester, String label) async {
  final target = find.text(label).first;
  await tester.ensureVisible(target);
  await tester.tap(target);
  await tester
      .runAsync(() => Future<void>.delayed(const Duration(milliseconds: 50)));
  await tester.pumpAndSettle();
}

Future<void> lastStep(WidgetTester tester) async {
  for (var i = 0; i < 3; i++) {
    await tap(tester, 'Tiếp tục');
  }
}

void main() {
  testWidgets(
      'restart restores input and resolves committed request without generating again',
      (tester) async {
    tester.view.physicalSize = const Size(430, 1100);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final first = PlanningRepository();
    final container = await loginForTrip(tester, first);
    await mountWizard(tester, container);
    await lastStep(tester);
    await tester.enterText(find.byType(TextField).first, 'Bản nhập riêng');
    await tap(tester, 'Tạo bản nháp');
    expect(first.requests, hasLength(1));
    final key = first.requests.single['generationKey'];
    await tester.pumpWidget(const SizedBox.shrink());
    await tester
        .runAsync(() => Future<void>.delayed(const Duration(milliseconds: 50)));
    final values =
        await tester.runAsync(() => const FlutterSecureStorage().readAll());
    final restarted = PlanningRepository();
    final next = await loginForTrip(tester, restarted,
        initialValues: values!, restore: true);
    await mountWizard(tester, next);
    expect(find.text('Khôi phục bản nhập'), findsOneWidget);
    await tap(tester, 'Khôi phục bản nhập');
    expect(
        tester.widget<TextField>(find.byType(TextField).first).controller!.text,
        'Bản nhập riêng');
    await tap(tester, 'Kiểm tra kết quả');
    expect(find.text('Recovered trip'), findsOneWidget);
    expect(restarted.lookupKeys, [key]);
    expect(restarted.requests, isEmpty);
  });

  testWidgets(
      'missing recovered result does not silently create a replacement trip',
      (tester) async {
    tester.view.physicalSize = const Size(430, 1100);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final first = PlanningRepository();
    final container = await loginForTrip(tester, first);
    await mountWizard(tester, container);
    await lastStep(tester);
    await tap(tester, 'Tạo bản nháp');
    await tester.pumpWidget(const SizedBox.shrink());
    await tester
        .runAsync(() => Future<void>.delayed(const Duration(milliseconds: 50)));
    final values =
        await tester.runAsync(() => const FlutterSecureStorage().readAll());
    for (final key
        in values!.keys.where((key) => key.startsWith('wizard_v1_'))) {
      final saved = jsonDecode(values[key]!) as Map<String, dynamic>;
      (saved['pending'] as Map<String, dynamic>)['createdAt'] = DateTime.now()
          .subtract(const Duration(days: 8))
          .toUtc()
          .toIso8601String();
      values[key] = jsonEncode(saved);
    }
    final restarted = PlanningRepository()..lookupFound = false;
    final next = await loginForTrip(tester, restarted,
        initialValues: values, restore: true);
    await mountWizard(tester, next);
    await tap(tester, 'Khôi phục bản nhập');
    await tap(tester, 'Kiểm tra kết quả');
    expect(restarted.requests, isEmpty);
    expect(find.textContaining('Chưa tìm thấy kết quả.'), findsOneWidget);
  });

  testWidgets(
      'late generation response cannot navigate or expose input after account switch',
      (tester) async {
    tester.view.physicalSize = const Size(430, 1100);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final repo = PlanningRepository()
      ..deferred = Completer<ItineraryResponseModel>();
    final container = await loginForTrip(tester, repo);
    await mountWizard(tester, container);
    await lastStep(tester);
    await tester.enterText(find.byType(TextField).first, 'Secret account A');
    await tap(tester, 'Tạo bản nháp');
    expect(repo.requests, hasLength(1));
    await tester
        .runAsync(() => container.read(authNotifierProvider.notifier).logout());
    final adapter =
        container.read(dioProvider).httpClientAdapter as SessionAdapter;
    adapter.account = {
      'id': 2,
      'email': 'b@example.test',
      'fullName': 'B',
      'role': 'ROLE_USER',
      'token': 'account-b'
    };
    await tester.runAsync(() => container
        .read(authNotifierProvider.notifier)
        .login('b@example.test', 'password'));
    repo.deferred!.complete(repo.trip('DRAFT'));
    await tester
        .runAsync(() => Future<void>.delayed(const Duration(milliseconds: 50)));
    await tester.pumpAndSettle();
    expect(find.text('Recovered trip'), findsNothing);
    expect(find.text('Secret account A'), findsNothing);
    expect(find.text('Bước 1 / 4'), findsOneWidget);
    final values =
        await tester.runAsync(() => const FlutterSecureStorage().readAll());
    expect(values!.values.any((value) => value.contains('Secret account A')),
        isFalse);
  });
  testWidgets('failed durable write prevents generation and keeps the form',
      (tester) async {
    tester.view.physicalSize = const Size(430, 1100);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final repo = PlanningRepository();
    final container =
        await loginForTrip(tester, repo, draftStore: UnwritableDraftStore());
    await mountWizard(tester, container);
    await lastStep(tester);
    await tester.enterText(find.byType(TextField).first, 'Giữ bản đang sửa');
    await tap(tester, 'Tạo bản nháp');
    expect(repo.requests, isEmpty);
    expect(
        tester.widget<TextField>(find.byType(TextField).first).controller!.text,
        'Giữ bản đang sửa');
    expect(find.textContaining('Chưa thể hoàn tất yêu cầu.'), findsOneWidget);
  });

  testWidgets('401 invalidates owner and removes the private local draft',
      (tester) async {
    final container = await loginForTrip(tester, PlanningRepository());
    final store = container.read(wizardDraftStoreProvider);
    await tester.runAsync(() => store.save(
        1,
        {
          'form': {'title': 'Private after 401'}
        },
        () => true));
    (container.read(dioProvider).httpClientAdapter as SessionAdapter).status =
        401;
    await tester.runAsync(() async {
      try {
        await container
            .read(dioProvider)
            .get<Map<String, dynamic>>('/itineraries');
      } catch (_) {}
      expect(await store.read(1, () => true), isNull);
    });
    expect(container.read(authNotifierProvider).isAuthenticated, isFalse);
  });
  testWidgets('definitive validation rejection allows editing and a new key', (tester) async {
    tester.view.physicalSize = const Size(430, 1100); tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize); addTearDown(tester.view.resetDevicePixelRatio);
    final repo = PlanningRepository()..rejectStatus = 400..failFirst = false;
    final container = await loginForTrip(tester, repo);
    await mountWizard(tester, container); await lastStep(tester);
    await tap(tester, 'Tạo bản nháp');
    expect(find.text('Input rejected'), findsOneWidget);
    repo.rejectStatus = null;
    await tester.enterText(find.byType(TextField).first, 'Corrected input');
    await tap(tester, 'Tạo bản nháp');
    expect(repo.requests, hasLength(2));
    expect(repo.requests.first['generationKey'], isNot(repo.requests.last['generationKey']));
    expect(find.text('Recovered trip'), findsOneWidget);
  });

}
