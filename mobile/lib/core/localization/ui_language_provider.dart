import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import '../storage/secure_storage_provider.dart';

const uiLanguageStorageKey = 'ui_language';
final initialUiLanguageProvider = Provider<String>((ref) => 'vi');
final uiLanguageProvider = StateNotifierProvider<UiLanguageNotifier, String>((ref) =>
  UiLanguageNotifier(ref.read(secureStorageProvider), ref.read(initialUiLanguageProvider)));

class UiLanguageNotifier extends StateNotifier<String> {
  UiLanguageNotifier(this._storage, String initial) : super(initial == 'en' ? 'en' : 'vi');
  final FlutterSecureStorage _storage;
  Future<void> _pending = Future.value();

  Future<void> select(String language) {
    if (!const ['vi', 'en'].contains(language)) return Future.value();
    state = language;
    final write = _pending.then((_) => _storage.write(key: uiLanguageStorageKey, value: language));
    _pending = write.catchError((Object _) {});
    return write;
  }
}
