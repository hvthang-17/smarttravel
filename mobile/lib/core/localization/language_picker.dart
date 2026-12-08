import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'app_language.dart';
import 'ui_language_provider.dart';

class LanguagePicker extends ConsumerWidget {
  const LanguagePicker({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) => DropdownButton<String>(
    value: ref.watch(uiLanguageProvider),
    underline: const SizedBox.shrink(),
    icon: const Icon(Icons.language),
    hint: const AppText('Ngôn ngữ'),
    items: const [
      DropdownMenuItem(value: 'vi', child: Text('Tiếng Việt')),
      DropdownMenuItem(value: 'en', child: Text('English')),
    ],
    onChanged: (value) async {
      if (value == null) return;
      try { await ref.read(uiLanguageProvider.notifier).select(value); }
      catch (_) {
        if (context.mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: AppText('Không lưu được ngôn ngữ. Hãy thử lại.')),
          );
        }
      }
    },
  );
}
