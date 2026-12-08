import 'dart:convert';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import '../network/api_configuration.dart';
import 'secure_storage_provider.dart';

final wizardDraftStoreProvider = Provider<WizardDraftStore>((ref) =>
    WizardDraftStore(ref.read(secureStorageProvider), resolveBaseUrl()));

class WizardDraftStore {
  WizardDraftStore(this.storage, this.backend);
  final FlutterSecureStorage storage;
  final String backend;
  final _revoked = <int>{};
  Future<void>? _queue;
  String _key(int id) => 'wizard_v1_${Uri.encodeComponent(backend)}_$id';

  Future<T> _serial<T>(Future<T> Function() action) {
    final previous = _queue;
    final next = previous == null ? Future<T>.sync(action) : previous.then((_) => action());
    _queue = next.then<void>((_) {}, onError: (Object _, StackTrace __) {});
    return next;
  }

  Future<Map<String, dynamic>?> read(int id, bool Function() active) =>
      _serial(() async {
        if (_revoked.contains(id) || !active()) return null;
        final text = await storage.read(key: _key(id));
        if (_revoked.contains(id) || !active() || text == null) return null;
        final value = jsonDecode(text) as Map<String, dynamic>;
        if (value['schemaVersion'] != 1 ||
            value['userId'] != id ||
            value['form'] is! Map) {
          throw const FormatException(
              'Bản nhập không tương thích. Hãy bỏ bản nhập để bắt đầu lại.');
        }
        return value;
      });

  Future<void> save(
          int id, Map<String, dynamic> value, bool Function() active) =>
      _serial(() async {
        if (_revoked.contains(id) || !active()) {
          throw StateError('Phiên đăng nhập đã thay đổi');
        }
        await storage.write(
            key: _key(id),
            value: jsonEncode({
              ...value,
              'schemaVersion': 1,
              'userId': id,
              'updatedAt': DateTime.now().toUtc().toIso8601String(),
            }));
      });

  Future<void> clear(int id) => _serial(() => storage.delete(key: _key(id)));

  Future<void> revoke(int id) {
    _revoked.add(id);
    return clear(id);
  }

  Future<void> newLogin(int id) async {
    await clear(id);
    _revoked.remove(id);
  }
}
