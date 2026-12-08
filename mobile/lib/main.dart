import 'package:flutter/material.dart';
import 'core/network/api_configuration.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:smarttravel_mobile/core/router/app_router.dart';
import 'package:smarttravel_mobile/core/theme/app_theme.dart';
import 'dart:convert';
import 'package:flutter/services.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:smarttravel_mobile/core/localization/app_language.dart';
import 'package:smarttravel_mobile/features/auth/presentation/providers/auth_provider.dart';
import 'core/storage/secure_storage_provider.dart';
import 'core/localization/ui_language_provider.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  try {
    resolveBaseUrl();
  } on FormatException catch (error) {
    runApp(MaterialApp(home: Scaffold(body: SafeArea(child: Padding(
      padding: const EdgeInsets.all(24),
      child: SelectableText('Không thể khởi tạo kết nối backend.\n${error.message}'),
    )))));
    return;
  }
  final translations = Map<String, String>.from(jsonDecode(
    await rootBundle.loadString('packages/smarttravel_shared/translations/en.json'),
  ) as Map<String, dynamic>);
  final container = ProviderContainer();
  String? language;
  try { language = await container.read(secureStorageProvider).read(key: uiLanguageStorageKey); }
  catch (_) { language = 'vi'; }
  container.dispose();
  runApp(ProviderScope(overrides: [initialUiLanguageProvider.overrideWithValue(language ?? 'vi')],
    child: SmartTravelApp(translations: translations)));
}

class SmartTravelApp extends ConsumerWidget {
  final Map<String, String> translations;
  const SmartTravelApp({super.key, this.translations = const {}});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    ref.listen(authNotifierProvider.select((user) => user.travelerProfile?.language), (_, language) {
      if (language != null) {
        ref.read(uiLanguageProvider.notifier).select(language).catchError((Object _) {});
      }
    });
    final language = ref.watch(authNotifierProvider.select((user) => user.travelerProfile?.language))
      ?? ref.watch(uiLanguageProvider) ?? 'vi';
    return AppLanguage(language: language, english: translations, child: MaterialApp.router(
      title: 'SmartTravel',
      locale: Locale(language),
      supportedLocales: const [Locale('vi'), Locale('en')],
      localizationsDelegates: GlobalMaterialLocalizations.delegates,
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      routerConfig: appRouter,
    ));
  }
}
