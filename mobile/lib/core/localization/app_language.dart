import 'package:flutter/material.dart';

class AppLanguage extends InheritedWidget {
  final String language;
  final Map<String, String> english;

  const AppLanguage({
    super.key,
    required this.language,
    required this.english,
    required super.child,
  });

  static String code(BuildContext context) =>
    context.dependOnInheritedWidgetOfExactType<AppLanguage>()?.language ?? 'vi';

  static String text(BuildContext context, String text) {
    final locale = context.dependOnInheritedWidgetOfExactType<AppLanguage>();
    if (locale?.language != 'en') return text;
    final exact = locale!.english[text];
    if (exact != null) return exact;
    final patterns = <(RegExp, String Function(Match))>[
      (RegExp(r'^Ngày (\d+) · (.*) chưa đủ giờ bắt đầu hoặc thời lượng để kiểm tra lịch\.$'),
        (m) => 'Day ${m[1]} · ${m[2]} needs a start time and duration to check the schedule.'),
      (RegExp(r'^Ngày (\d+) · (.*) chồng giờ hoặc đứng sai thứ tự thời gian với hoạt động trước\.$'),
        (m) => 'Day ${m[1]} · ${m[2]} overlaps or is out of order with the previous activity.'),
      (RegExp(r'^Ngày (\d+) · (.*) không đủ thời gian di chuyển và đệm từ hoạt động trước\.$'),
        (m) => 'Day ${m[1]} · ${m[2]} needs more travel and buffer time after the previous activity.'),
      (RegExp(r'^Ngày (\d+) · (.*) chưa có giá tham khảo\.$'),
        (m) => 'Day ${m[1]} · ${m[2]} has no reference price.'),
      (RegExp(r'^Ngày (\d+) · (.*) chỉ tính giá tối thiểu\.$'),
        (m) => 'Day ${m[1]} · ${m[2]} uses the minimum price only.'),
      (RegExp(r'^Ngày (\d+) · (.*) chưa rõ giờ mở cửa\. Hãy xác nhận trước khi ghé\.$'),
        (m) => 'Day ${m[1]} · ${m[2]} has unknown opening hours. Confirm before visiting.'),
      (RegExp(r'^Ngày (\d+) · (.*) nằm ngoài ca mở cửa\.$'),
        (m) => 'Day ${m[1]} · ${m[2]} is scheduled outside opening hours.'),
      (RegExp(r'^Ngày (\d+) chưa có hoạt động\.$'), (m) => 'Day ${m[1]} has no activities.'),
      (RegExp(r'^Ngày (\d+) chưa đủ lượt tham quan theo nhịp độ\. Thử mở rộng sở thích, đổi ngày hoặc tăng ngân sách\.$'),
        (m) => 'Day ${m[1]} has fewer visits than the selected pace. Broaden your interests, change dates or increase the budget.'),
      (RegExp(r'^Chưa xếp điểm bắt buộc: (.*)\. Hãy chọn giờ phù hợp hoặc đổi ngày\.$'),
        (m) => 'Required place not scheduled: ${m[1]}. Choose a suitable time or another day.'),
      (RegExp(r'^Chưa xếp được điểm bắt buộc: (.*)\. Hãy kiểm tra giờ mở cửa, ngân sách và thời gian đi hoặc đổi ngày\.$'),
        (m) => 'Required places not scheduled: ${m[1]}. Check opening hours, budget and travel time, or change dates.'),
      (RegExp(r'^(.*) chưa có giá tham khảo\.$'), (m) => '${m[1]} has no reference price.'),
      (RegExp(r'^(.*) chỉ có giá tối thiểu, dự toán có thể tăng\.$'),
        (m) => '${m[1]} only has a minimum price; the estimate may increase.'),
      (RegExp(r'^(.*) chưa rõ giờ mở cửa, cần xác nhận trước khi ghé\.$'),
        (m) => '${m[1]} has unknown opening hours. Confirm before visiting.'),
      (RegExp(r'^Chuyến đi Đà Nẵng (.*)$'), (m) => 'Da Nang trip ${textFor(context, m[1]!)}'),
      (RegExp(r'^(\d+) đêm$'), (m) => '${m[1]} nights'),
      (RegExp(r'^(\d+) ngày$'), (m) => '${m[1]} days'),
      (RegExp(r'^(\d+) điểm đến$'), (m) => '${m[1]} places'),
      (RegExp(r'^Thêm điểm đến vào Ngày (\d+)$'), (m) => 'Add a place to day ${m[1]}'),
      (RegExp(r'^Ngày (\d+)( · .*| – .*| - .*|, .*)$'), (m) => 'Day ${m[1]}${m[2]}'),
      (RegExp(r'^(.*) \(kiểm tra lại\)$'), (m) => '${textFor(context, m[1]!)} (check again)'),
      (RegExp(r'^(.*) \(không khả dụng\)$'), (m) => '${textFor(context, m[1]!)} (unavailable)'),
      (RegExp(r'^Đã sao chép: (.*)$'), (m) => 'Copied: ${m[1]}'),
      (RegExp(r'^(\d+) lượt đánh giá$'), (m) => '${m[1]} reviews'),
      (RegExp(r'^Giá tham khảo mỗi người · (.*)$'), (m) => 'Reference price per person · ${textFor(context, m[1]!)}'),
      (RegExp(r'^(Từ|Tối đa|Vượt:|Còn lại:) (.*)$'),
        (m) => '${const {'Từ': 'From', 'Tối đa': 'Up to', 'Vượt:': 'Over:', 'Còn lại:': 'Remaining:'}[m[1]]} ${textFor(context, m[2]!)}'),
      (RegExp(r'^(.*), phiên bản (\d+)\. Tải lại sẽ bỏ bản sửa cục bộ\. Bạn có muốn thay thế\?$'),
        (m) => '${m[1]}, version ${m[2]}. Reloading will discard local edits. Replace them?'),
      (RegExp(r'^([\d., –/]+) (?:đ|VNĐ)(.*)$'), (m) => '${m[1]} VND${textFor(context, m[2]!)}'),
      (RegExp(r'^(.*) · (\d+) phút$'), (m) => '${m[1]} · ${m[2]} minutes'),
      (RegExp(r'^Ngày (\d+)$'), (m) => 'Day ${m[1]}'),
      (RegExp(r'^Bước (\d+) / (\d+)$'), (m) => 'Step ${m[1]} / ${m[2]}'),
      (RegExp(r'^(\d+) ngày (\d+) đêm$'), (m) => '${m[1]} days, ${m[2]} nights'),
      (RegExp(r'^(\d+) người$'), (m) => '${m[1]} travelers'),
      (RegExp(r'^(\d+) phút$'), (m) => '${m[1]} minutes'),
      (RegExp(r'^Chọn địa điểm \((\d+)/5\)$'), (m) => 'Choose places (${m[1]}/5)'),
      (RegExp(r'^Thêm địa điểm vào Ngày (\d+)$'), (m) => 'Add a place to day ${m[1]}'),
      (RegExp(r'^Ngày (\d+) · (.*)$'), (m) => 'Day ${m[1]} · ${m[2]}'),
      (RegExp(r'^(\d+)/5 sao(.*)$'), (m) => '${m[1]}/5 stars${m[2]}'),
      (RegExp(r'^(\d+) sao$'), (m) => '${m[1]} stars'),
      (RegExp(r'^(\d+) chuyến đi$'), (m) => '${m[1]} trips'),
      (RegExp(r'^(\d+)/(\d+) ảnh$'), (m) => '${m[1]}/${m[2]} photos'),
      (RegExp(r'^(.*)% ngân sách$'), (m) => '${m[1]}% of budget'),
      (RegExp(r'^Chi phí đã biết: (.*)$'), (m) => 'Known cost: ${m[1]}'),
      (RegExp(r'^Chi phí dự kiến vượt ngân sách (.*) VNĐ\.$'),
        (m) => 'Estimated cost is ${m[1]} VND over budget.'),
      (RegExp(r'^Cảm giác như (.*)$'), (m) => 'Feels like ${m[1]}'),
      (RegExp(r'^Mốc dự báo: (.*)$'), (m) => 'Forecast time: ${m[1]}'),
      (RegExp(r'^Khả năng mưa: (\d+)%$'), (m) => 'Chance of rain: ${m[1]}%'),
      (RegExp(r'^Hết hạn lúc (.*)$'), (m) => 'Expires at ${m[1]}'),
      (RegExp(r'^Điểm (\d+)$'), (m) => 'Place ${m[1]}'),
      (RegExp(r'^Điểm xuất phát · (.*)$'), (m) => 'Starting point · ${m[1]}'),
      (RegExp(r'^Ước tính: ~(.*) đ / người$'), (m) => 'Estimate: ~${m[1]} VND / person'),
      (RegExp(r'^(.*) · (\d+) ngày$'), (m) => '${m[1]} · ${m[2]} days'),
      (RegExp(r'^(.*) · Chỉ xem$'), (m) => '${m[1]} · Read only'),
      (RegExp(r'^(.*) VNĐ \(đã biết\)$'), (m) => '${m[1]} VND (known)'),
      (RegExp(r'^Lịch trình “(.*)” sẽ bị xóa và liên kết chia sẻ sẽ mất hiệu lực\.$'),
        (m) => 'Itinerary “${m[1]}” will be deleted and its shared links will stop working.'),
      (RegExp(r'^Chọn điểm muốn đưa vào lịch trình\. Đã chọn (.*)\.$'),
        (m) => 'Choose places for this trip. Selected ${m[1]}.'),
      (RegExp(r'^Tổng chi phí vượt (.*) VNĐ so với hạn mức ban đầu\. Hãy cân nhắc điều chỉnh hoặc tăng ngân sách\.$'),
        (m) => 'Known cost exceeds the budget by ${m[1]} VND. Adjust activities or increase the budget.'),
    ];
    for (final (pattern, translate) in patterns) {
      final match = pattern.firstMatch(text);
      if (match != null) return translate(match);
    }
    const days = {'T2': 'Mon', 'T3': 'Tue', 'T4': 'Wed', 'T5': 'Thu', 'T6': 'Fri', 'T7': 'Sat', 'CN': 'Sun'};
    if (!RegExp(r'^(T[2-7]|CN)(?:[–-](?:T[2-7]|CN))?:').hasMatch(text)) return text;
    return text.replaceAllMapped(RegExp(r'\b(T[2-7]|CN)\b'), (match) => days[match[0]]!)
      .replaceAll('Chưa rõ giờ mở cửa', 'Opening hours unknown')
      .replaceAll('Chưa đặt giờ', 'Time not set')
      .replaceAll('Chưa rõ', 'Unknown').replaceAll('Đóng cửa', 'Closed')
      .replaceAll('Mở cả ngày', 'Open all day');
  }

  static String textFor(BuildContext context, String value) => text(context, value);

  @override
  bool updateShouldNotify(AppLanguage oldWidget) =>
      language != oldWidget.language || english != oldWidget.english;
}

class AppText extends StatelessWidget {
  final String data;
  final TextStyle? style;
  final StrutStyle? strutStyle;
  final TextAlign? textAlign;
  final TextDirection? textDirection;
  final Locale? locale;
  final bool? softWrap;
  final TextOverflow? overflow;
  final TextScaler? textScaler;
  final int? maxLines;
  final String? semanticsLabel;
  final TextWidthBasis? textWidthBasis;
  final TextHeightBehavior? textHeightBehavior;
  final Color? selectionColor;

  const AppText(this.data, {
    super.key, this.style, this.strutStyle, this.textAlign, this.textDirection,
    this.locale, this.softWrap, this.overflow, this.textScaler, this.maxLines,
    this.semanticsLabel, this.textWidthBasis, this.textHeightBehavior,
    this.selectionColor,
  });

  @override
  Widget build(BuildContext context) => Text(
    AppLanguage.text(context, data),
    style: style, strutStyle: strutStyle, textAlign: textAlign,
    textDirection: textDirection, locale: locale, softWrap: softWrap,
    overflow: overflow, textScaler: textScaler, maxLines: maxLines,
    semanticsLabel: semanticsLabel == null ? null : AppLanguage.text(context, semanticsLabel!),
    textWidthBasis: textWidthBasis, textHeightBehavior: textHeightBehavior,
    selectionColor: selectionColor,
  );
}
