import 'package:smarttravel_mobile/core/network/api_configuration.dart';
import 'package:smarttravel_mobile/core/localization/app_language.dart';
import 'package:smarttravel_mobile/core/theme/app_theme.dart';
import 'delete_account_dialog.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:smarttravel_mobile/features/auth/presentation/providers/auth_provider.dart';

class ProfileSettingsSection extends ConsumerStatefulWidget {
  const ProfileSettingsSection({super.key});

  @override
  ConsumerState<ProfileSettingsSection> createState() => _ProfileSettingsSectionState();
}

class _ProfileSettingsSectionState extends ConsumerState<ProfileSettingsSection> {
  void _confirmLogout() {
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const AppText('Đăng xuất'),
        content: const AppText('Bạn có chắc chắn muốn đăng xuất khỏi tài khoản không? Bản nhập chuyến đi trên thiết bị sẽ bị xóa.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const AppText('Hủy'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: AppTheme.statusError),
            onPressed: () async {
              Navigator.pop(ctx);
              await ref.read(authNotifierProvider.notifier).logout();
              if (mounted) {
                context.go('/login');
              }
            },
            child: const AppText('Đăng xuất'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Material(
          color: AppTheme.surfaceCard,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
            side: const BorderSide(color: AppTheme.borderSubtle),
          ),
          clipBehavior: Clip.antiAlias,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
                child: AppText('Tài khoản & Cài đặt', style: Theme.of(context).textTheme.titleMedium),
              ),
              ListTile(
                iconColor: AppTheme.seaDeep,
                leading: const Icon(Icons.dns_outlined),
                title: const AppText('Kết nối máy chủ'),
                trailing: const Icon(Icons.info_outline),
                onTap: () => showDialog<void>(context: context, builder: (dialogContext) => AlertDialog(
                  title: const AppText('Kết nối máy chủ'),
                  content: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
                    SelectableText(resolveBaseUrl()),
                    const SizedBox(height: 12),
                    const AppText('Khi dùng backend trong mạng nội bộ, điện thoại và máy tính cần cùng Wi-Fi. Địa chỉ máy chủ được chọn khi build ứng dụng.'),
                  ]),
                  actions: [TextButton(onPressed: () => Navigator.pop(dialogContext), child: const AppText('Đóng'))],
                )),
              ),
              const Divider(height: 1, indent: 16, endIndent: 16, color: AppTheme.borderSubtle),
              ListTile(
                iconColor: AppTheme.textPrimary,
                leading: const Icon(Icons.logout),
                title: const AppText('Đăng xuất'),
                trailing: const Icon(Icons.chevron_right),
                onTap: _confirmLogout,
              ),
              const Divider(height: 1, indent: 16, endIndent: 16, color: AppTheme.borderSubtle),
              ListTile(
                iconColor: AppTheme.statusError,
                textColor: AppTheme.statusError,
                leading: const Icon(Icons.delete_outline),
                title: const AppText('Xóa tài khoản'),
                trailing: const Icon(Icons.chevron_right),
                onTap: () async {
                  final router = GoRouter.of(context);
                  final deleted = await showDialog<bool>(context: context, barrierDismissible: false,
                    builder: (_) => const DeleteAccountDialog());
                  if (deleted == true) router.go('/login');
                },
              ),
            ],
          ),
        ),
      ],
    );
  }
}
