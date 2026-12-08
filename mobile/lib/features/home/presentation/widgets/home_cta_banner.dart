import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:smarttravel_mobile/core/localization/app_language.dart';
import 'package:smarttravel_mobile/core/theme/app_theme.dart';

class HomeCtaBanner extends StatelessWidget {
  const HomeCtaBanner({super.key});

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 24),
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(
          color: AppTheme.secondarySurface,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: AppTheme.secondaryCoral.withValues(alpha: .35)),
        ),
        child: Column(
          children: [
            AppText('Lịch trình Đà Nẵng',
                textAlign: TextAlign.center,
                style: text.headlineSmall?.copyWith(color: AppTheme.seaDeep, fontWeight: FontWeight.w700)),
            const SizedBox(height: 8),
            AppText('Chọn ngày đi, sở thích và ngân sách của bạn.',
                textAlign: TextAlign.center,
                style: text.bodyMedium?.copyWith(color: AppTheme.textSecondary)),
            const SizedBox(height: 16),
            FilledButton.icon(
              style: FilledButton.styleFrom(
                backgroundColor: AppTheme.seaDeep,
                foregroundColor: Colors.white,
              ),
              onPressed: () => context.push('/trip-wizard'),
              icon: const Icon(Icons.event_available_outlined, size: 20),
              label: const AppText('Tạo lịch trình', textAlign: TextAlign.center),
            ),
          ],
        ),
      ),
    );
  }
}
