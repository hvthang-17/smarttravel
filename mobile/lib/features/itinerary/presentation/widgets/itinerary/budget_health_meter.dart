import 'package:smarttravel_mobile/core/localization/app_language.dart';
import 'package:smarttravel_mobile/core/utils/vietnamese_currency.dart';
import 'package:smarttravel_mobile/core/utils/destination_categories.dart';
import 'package:flutter/material.dart';

import 'budget_limit_notice.dart';

class BudgetHealthMeter extends StatelessWidget {
  final int totalEstimatedCost;
  final int maxBudgetVnd;
  final double budgetUtilizationPercent;
  final String budgetHealth;
  final Map<String, int> categoryBreakdown;
  final VoidCallback? onAdjustBudget;

  const BudgetHealthMeter({
    super.key,
    required this.totalEstimatedCost,
    required this.maxBudgetVnd,
    required this.budgetUtilizationPercent,
    required this.budgetHealth,
    this.categoryBreakdown = const {},
    this.onAdjustBudget,
  });

  static const Color greenSafe = Color(0xFF2A9D8F);
  static const Color yellowWarning = Color(0xFFE9C46A);
  static const Color redOverbudget = Color(0xFFE76F51);

  Color get _statusColor {
    if (budgetHealth == 'OVERBUDGET' || budgetUtilizationPercent > 100.0) {
      return redOverbudget;
    } else if (budgetHealth == 'WARNING' || budgetUtilizationPercent >= 85.0) {
      return yellowWarning;
    }
    return greenSafe;
  }


  @override
  Widget build(BuildContext context) {
    if (budgetHealth == 'UNKNOWN') {
      return Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(color: Colors.white, border: Border.all(color: const Color(0xFFCBD5E1)), borderRadius: BorderRadius.circular(16)),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          const AppText('Chưa đủ dữ liệu chi phí', style: TextStyle(fontWeight: FontWeight.bold, color: Color(0xFF334155))),
          const SizedBox(height: 8),
          AppText('Chi phí đã biết: ${formatVndAmount(totalEstimatedCost)} VNĐ'),
          const AppText('Chưa thể kết luận ngân sách còn lại. Một số hoạt động chưa có giá.'),
          ...categoryBreakdown.entries.map((entry) => AppText('${categoryLabel(entry.key)}: ${formatVndAmount(entry.value)} VNĐ (đã biết)')),
          if (onAdjustBudget != null) TextButton(onPressed: onAdjustBudget, child: const AppText('Điều chỉnh ngân sách')),
        ]),
      );
    }
    final isOverbudget =
        budgetHealth == 'OVERBUDGET' || budgetUtilizationPercent > 100.0;
    final isWarning =
        budgetHealth == 'WARNING' || (budgetUtilizationPercent >= 85.0 && !isOverbudget);
    final remainingVnd = maxBudgetVnd - totalEstimatedCost;
    final progressValue = (totalEstimatedCost / (maxBudgetVnd > 0 ? maxBudgetVnd : 1)).clamp(0.0, 1.0);

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: isOverbudget ? redOverbudget : const Color(0xFFE2E8F0),
          width: isOverbudget ? 1.5 : 1.0,
        ),
        boxShadow: const [
          BoxShadow(
            color: Color(0x0A0F172A),
            blurRadius: 8,
            offset: Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Expanded(
                child: Row(
                  children: [
                    Icon(
                      Icons.account_balance_wallet_outlined,
                      size: 20,
                      color: Color(0xFF0077B6),
                    ),
                    SizedBox(width: 8),
                    Expanded(
                      child: AppText(
                        'Ngân sách chuyến đi',
                        style: TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.w600,
                          color: Color(0xFF0F172A),
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: const Color(0xFFEDF2F7),
                  borderRadius: BorderRadius.circular(4),
                ),
                child: const AppText(
                  'ƯỚC TÍNH',
                  style: TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w700,
                    color: Color(0xFF64748B),
                  ),
                ),
              ),
            ],
          ),

          const SizedBox(height: 12),

          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.baseline,
              textBaseline: TextBaseline.alphabetic,
              children: [
                AppText(
                  '${formatVndAmount(totalEstimatedCost)} ',
                  style: TextStyle(
                    fontSize: 22,
                    fontWeight: FontWeight.w700,
                    color: isOverbudget ? redOverbudget : const Color(0xFF0F172A),
                  ),
                ),
                AppText(
                  '/ ${formatVndAmount(maxBudgetVnd)} VNĐ',
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w500,
                    color: Color(0xFF64748B),
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(height: 10),

          ClipRRect(
            borderRadius: BorderRadius.circular(999),
            child: LinearProgressIndicator(
              value: progressValue,
              backgroundColor: const Color(0xFFE2E8F0),
              valueColor: AlwaysStoppedAnimation<Color>(_statusColor),
              minHeight: 8,
            ),
          ),

          const SizedBox(height: 8),

          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              AppText(
                '${budgetUtilizationPercent.toStringAsFixed(1)}% ngân sách',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                  color: _statusColor,
                ),
              ),
              AppText(
                isOverbudget
                    ? 'Vượt: ${formatVndAmount(-remainingVnd)} VNĐ'
                    : 'Còn lại: ${formatVndAmount(remainingVnd)} VNĐ',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                  color: isOverbudget ? redOverbudget : greenSafe,
                ),
              ),
            ],
          ),

          if (isOverbudget || isWarning)
            Padding(
              padding: const EdgeInsets.only(top: 12),
              child: BudgetLimitNotice(
                excess: isOverbudget ? formatVndAmount(-remainingVnd) : null,
              ),
            ),

          if (categoryBreakdown.isNotEmpty) ...[
            const Divider(height: 24, color: Color(0xFFE2E8F0)),
            const AppText(
              'Phân bổ theo danh mục:',
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w600,
                color: Color(0xFF0F172A),
              ),
            ),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              runSpacing: 6,
              children: categoryBreakdown.entries.map((entry) {
                return Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF1F5F9),
                    borderRadius: BorderRadius.circular(6),
                  ),
                  child: AppText(
                    '${categoryLabel(entry.key)}: ${formatVndAmount(entry.value)} đ',
                    style: const TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w500,
                      color: Color(0xFF475569),
                    ),
                  ),
                );
              }).toList(),
            ),
          ],
        ],
      ),
    );
  }
}
