import 'dart:convert';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:smarttravel_mobile/core/storage/wizard_draft_store.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  const storage = FlutterSecureStorage();
  setUp(() => FlutterSecureStorage.setMockInitialValues({}));
  Map<String, dynamic> draft(String title) => {
        'form': {'title': title}
      };

  test('persists across store restart and isolates owner and backend',
      () async {
    final store = WizardDraftStore(storage, 'https://one.test/api/v1');
    await store.save(1, draft('Private A'), () => true);
    final restarted = WizardDraftStore(storage, store.backend);
    expect(
        (await restarted.read(1, () => true))?['form'], {'title': 'Private A'});
    expect(await restarted.read(2, () => true), isNull);
    expect(
        await WizardDraftStore(storage, 'https://two.test/api/v1')
            .read(1, () => true),
        isNull);
    expect(
        (await storage.readAll()).values.single, isNot(contains('jwt_token')));
  });

  test('queued writes from a replaced session are rejected', () async {
    final store = WizardDraftStore(storage, 'https://one.test/api/v1');
    var active = true;
    final first = store.save(1, draft('Committed input'), () => true);
    final write = store.save(1, draft('Old session'), () => active);
    active = false;
    await first;
    await expectLater(write, throwsStateError);
    expect((await store.read(1, () => true))?['form'], {'title': 'Committed input'});
  });

  test('logout deletes saved data and blocks late writes until a new login',
      () async {
    final store = WizardDraftStore(storage, 'https://one.test/api/v1');
    await store.save(1, draft('Before logout'), () => true);
    await store.revoke(1);
    await expectLater(
        store.save(1, draft('Late response'), () => true), throwsStateError);
    expect(await storage.readAll(), isEmpty);
    await store.newLogin(1);
    expect(await store.read(1, () => true), isNull);
    await store.save(1, draft('New session'), () => true);
    expect(
        (await store.read(1, () => true))?['form'], {'title': 'New session'});
  });

  test(
      'corrupt or wrong-owner payload is not silently assigned to current user',
      () async {
    final store = WizardDraftStore(storage, 'https://one.test/api/v1');
    await store.save(1, draft('A'), () => true);
    final key = (await storage.readAll()).keys.single;
    await storage.write(
        key: key,
        value: jsonEncode(
            {'schemaVersion': 1, 'userId': 2, 'form': <String, dynamic>{}}));
    await expectLater(store.read(1, () => true), throwsFormatException);
    await storage.write(key: key, value: 'corrupt');
    await expectLater(store.read(1, () => true), throwsFormatException);
    await store.clear(1);
    expect(await store.read(1, () => true), isNull);
  });
}
