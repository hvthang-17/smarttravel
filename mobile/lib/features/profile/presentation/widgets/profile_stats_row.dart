import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:smarttravel_mobile/core/localization/app_language.dart';
import 'package:smarttravel_mobile/core/theme/app_theme.dart';
import 'package:smarttravel_mobile/features/profile/presentation/providers/profile_trip_stats_provider.dart';

class ProfileStatsRow extends ConsumerWidget {
  const ProfileStatsRow({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final statsAsync = ref.watch(profileTripStatsProvider);

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppTheme.surfaceCard,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.borderSubtle),
      ),
      child: statsAsync.when(skipLoadingOnReload: false,
        data: (stats) => Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            AppText('Thống kê chuyến đi', style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: 8),
            _buildStatItem(context, stats.total, 'Chuyến đã lưu'),
            const Divider(height: 1, color: AppTheme.borderSubtle),
            _buildStatItem(context, stats.completed, 'Chuyến đã kết thúc'),
            const Divider(height: 1, color: AppTheme.borderSubtle),
            _buildStatItem(context, stats.destinations, 'Điểm trong chuyến đã lưu'),
          ],
        ),
        loading: () => const Center(
          child: Padding(
            padding: EdgeInsets.symmetric(vertical: 8),
            child: SizedBox(
              height: 20,
              width: 20,
              child: CircularProgressIndicator(strokeWidth: 2),
            ),
          ),
        ),
        error: (_, __) => Center(
          child: TextButton(
            onPressed: () => ref.invalidate(profileTripStatsProvider),
            child: const AppText('Không tải được thống kê. Thử lại'),
          ),
        ),
      ),
    );
  }

  Widget _buildStatItem(BuildContext context, int number, String label) {
    final text = Theme.of(context).textTheme;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 10),
      child: Row(children: [
        Expanded(child: AppText(label, style: text.bodyMedium?.copyWith(color: AppTheme.textSecondary))),
        const SizedBox(width: 12),
        Flexible(child: Text('$number', textAlign: TextAlign.end,
          style: text.titleMedium?.copyWith(color: AppTheme.seaDeep, fontWeight: FontWeight.w700))),
      ]),
    );
  }
}
