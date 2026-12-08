import 'package:flutter/material.dart';
import 'package:smarttravel_mobile/core/localization/app_language.dart';

class BudgetLimitNotice extends StatelessWidget {
  const BudgetLimitNotice({super.key, this.excess});

  final String? excess;

  @override
  Widget build(BuildContext context) {
    final isOver = excess != null;
    final ink = isOver ? const Color(0xFF9D2520) : const Color(0xFF854500);
    return DecoratedBox(
      decoration: BoxDecoration(
        color: isOver ? const Color(0xFFFDF2F0) : const Color(0xFFFEF9E7),
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: ink),
      ),
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(isOver ? Icons.warning_amber : Icons.info_outline,
                color: ink, size: 18),
            const SizedBox(width: 8),
            Expanded(
              child: AppText(
                isOver
                    ? 'Chi phí dự kiến vượt ngân sách $excess VNĐ.'
                    : 'Chi phí dự kiến đã dùng ít nhất 85% ngân sách.',
                style: TextStyle(color: ink),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
