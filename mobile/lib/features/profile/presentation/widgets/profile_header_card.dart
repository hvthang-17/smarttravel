import 'package:flutter/material.dart';
import 'package:smarttravel_mobile/core/localization/app_language.dart';
import 'package:smarttravel_mobile/core/theme/app_theme.dart';
import 'package:smarttravel_mobile/features/auth/data/models/user_model.dart';
import 'package:smarttravel_mobile/features/profile/presentation/widgets/edit_profile_dialog.dart';

class ProfileHeaderCard extends StatelessWidget {
  const ProfileHeaderCard({super.key, required this.authState});

  final UserState authState;

  @override
  Widget build(BuildContext context) {
    final name = authState.fullName?.trim() ?? '';
    final email = authState.email?.trim() ?? '';
    final persona = authState.persona?.trim() ?? '';
    final bio = authState.bio?.trim() ?? '';
    final text = Theme.of(context).textTheme;
    const avatars = [Icons.person, Icons.hiking, Icons.camera_alt, Icons.beach_access];
    final avatar = avatars[(authState.avatarIndex ?? 0).clamp(0, avatars.length - 1)];

    return DecoratedBox(
      decoration: BoxDecoration(
        color: AppTheme.seaDeep,
        borderRadius: BorderRadius.circular(16),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            CircleAvatar(
              radius: 26,
              backgroundColor: AppTheme.primarySurface,
              foregroundColor: AppTheme.seaDeep,
              child: Icon(avatar, size: 28),
            ),
            const SizedBox(width: 12),
            Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(name.isEmpty ? AppLanguage.text(context, 'Người dùng') : name,
                style: text.titleLarge?.copyWith(color: Colors.white, fontWeight: FontWeight.w700)),
              if (email.isNotEmpty) ...[
                const SizedBox(height: 4),
                Text(email, style: text.bodyMedium?.copyWith(color: AppTheme.primarySurface)),
              ],
              if (persona.isNotEmpty) ...[
                const SizedBox(height: 8),
                Text(persona, style: text.bodySmall?.copyWith(color: AppTheme.primarySurface)),
              ],
            ])),
          ]),
          if (bio.isNotEmpty) ...[
            const SizedBox(height: 12),
            Text(bio, style: text.bodyMedium?.copyWith(color: Colors.white)),
          ],
          const SizedBox(height: 16),
          FilledButton.icon(
            style: FilledButton.styleFrom(
              backgroundColor: AppTheme.primarySurface,
              foregroundColor: AppTheme.seaDeep,
            ),
            onPressed: () => EditProfileBottomSheet.show(context, authState),
            icon: const Icon(Icons.edit_outlined, size: 18),
            label: const AppText('Chỉnh sửa'),
          ),
        ]),
      ),
    );
  }
}
