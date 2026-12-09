export interface TopicMeta {
  slug: string;
  label_vi: string;
  description_vi: string;
}

export const VOCAB_TOPICS: TopicMeta[] = [
  {
    slug: "food_dining",
    label_vi: "Ẩm thực & Nhà hàng",
    description_vi: "Đồ ăn, thức uống, gọi món và nấu nướng",
  },
  {
    slug: "travel_places",
    label_vi: "Di chuyển & Địa điểm",
    description_vi: "Nhà ga, phương tiện, chỉ đường và du lịch",
  },
  {
    slug: "work_business",
    label_vi: "Công việc & Công sở",
    description_vi: "Công ty, cuộc họp, nghề nghiệp và kinh tế",
  },
  {
    slug: "daily_life",
    label_vi: "Gia đình & Đời sống",
    description_vi: "Người thân, nhà cửa, vật dụng và sinh hoạt",
  },
  {
    slug: "study_culture",
    label_vi: "Học tập & Văn hóa",
    description_vi: "Trường học, sách vở, kỳ thi và nghệ thuật",
  },
  {
    slug: "emotions_mind",
    label_vi: "Cảm xúc & Tính chất",
    description_vi: "Tâm trạng, tính cách, suy nghĩ và miêu tả",
  },
  {
    slug: "time_numbers",
    label_vi: "Thời gian & Con số",
    description_vi: "Ngày tháng, giờ giấc, số đếm và tần suất",
  },
  {
    slug: "shopping_money",
    label_vi: "Mua sắm & Tài chính",
    description_vi: "Tiền bạc, giá cả, cửa hàng và giao dịch",
  },
  {
    slug: "health_nature",
    label_vi: "Sức khỏe & Tự nhiên",
    description_vi: "Cơ thể, y tế, thời tiết và môi trường",
  },
  {
    slug: "communication_actions",
    label_vi: "Giao tiếp & Hành động",
    description_vi: "Chào hỏi, hội thoại và động từ thông dụng",
  },
];

const TOPIC_RULES: Array<{
  slug: string;
  textRx: RegExp;
  kanjiRx: RegExp;
}> = [
  {
    slug: "food_dining",
    textRx: /\b(ăn|uống|cơm|mì|trà|cà phê|nước|bánh|thịt|cá|rau|trái cây|quả|rượu|bia|ngon|ngọt|mặn|cay|đắng|chua|bếp|nấu|bữa|tiệc|quán|nhà hàng|thực đơn|food|eat|drink|tea|coffee|rice|meat|fish|fruit|vegetable|cook|kitchen|restaurant|delicious|hungry|thirsty)\b/i,
    kanjiRx: /[食飲茶飯菜肉魚果酒麺米卵塩糖味料理焼煮沸]/,
  },
  {
    slug: "travel_places",
    textRx: /\b(đi|đến|về|ga|tàu|xe|máy bay|đường|phố|bến|cổng|bản đồ|du lịch|khách sạn|sân bay|bên trái|bên phải|phía|chỗ|nơi|thành phố|quốc gia|nước ngoài|tỉnh|làng|train|station|bus|car|plane|airport|road|street|travel|trip|hotel|map|north|south|east|west|arrive|depart)\b/i,
    kanjiRx: /[駅電車飛行機道街路旅空港乗降着北南東西角橋船島都]/,
  },
  {
    slug: "work_business",
    textRx: /\b(công ty|công việc|việc|làm việc|nhân viên|giám đốc|sếp|trưởng|họp|báo cáo|dự án|hợp đồng|kinh tế|doanh nghiệp|văn phòng|nghề|lương|kinh doanh|sản xuất|kỹ thuật|máy tính|tài liệu|kế hoạch|work|job|company|office|meeting|report|business|manager|boss|salary|economy|industry|factory|plan|contract|computer)\b/i,
    kanjiRx: /[社仕業務職部長課会議報経済営労工場製産企資料計]/,
  },
  {
    slug: "shopping_money",
    textRx: /\b(mua|bán|tiền|giá|rẻ|đắt|cửa hàng|siêu thị|chợ|trả|thanh toán|yên|tệ|túi|quần|áo|giày|mũ|kính|quà|hàng hóa|buy|sell|money|price|cheap|expensive|shop|store|market|pay|cash|bag|clothes|shirt|shoes|hat|gift)\b/i,
    kanjiRx: /[買売店円金銀銭貨値安高服靴帽財布品物贈]/,
  },
  {
    slug: "time_numbers",
    textRx: /\b(giờ|phút|giây|ngày|hôm nay|hôm qua|ngày mai|tuần|tháng|năm|mùa|sáng|trưa|chiều|tối|đêm|luôn|thường|thỉnh thoảng|lần|số|đếm|một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười|trăm|nghìn|vạn|time|hour|minute|day|today|yesterday|tomorrow|week|month|year|morning|night|always|often|sometimes|number|first|second)\b/i,
    kanjiRx: /[時分秒今日昨明週月年朝昼晩夜春秋冬数番半毎]/,
  },
  {
    slug: "health_nature",
    textRx: /\b(bệnh|ốm|đau|thuốc|bác sĩ|bệnh viện|khỏe|mệt|ngủ|đầu|tay|chân|mắt|tai|mũi|miệng|tim|thời tiết|mưa|nắng|gió|tuyết|mây|núi|sông|biển|cây|hoa|chó|mèo|chim|động vật|môi trường|sick|ill|pain|medicine|doctor|hospital|healthy|tired|sleep|body|head|hand|foot|eye|weather|rain|wind|snow|cloud|mountain|river|sea|tree|flower|animal|nature)\b/i,
    kanjiRx: /[病院医痛薬体頭手足目耳口心熱風雨雪雲晴山川海木花犬猫鳥動物環境]/,
  },
  {
    slug: "study_culture",
    textRx: /\b(học|trường|lớp|giáo viên|thầy|cô|học sinh|sinh viên|sách|bút|vở|từ điển|bài|thi|kiểm tra|chữ|tiếng|ngôn ngữ|đọc|viết|văn hóa|lịch sử|âm nhạc|nhạc|phim|tranh|ảnh|lễ hội|study|learn|school|class|teacher|student|book|pen|dictionary|exam|test|language|read|write|culture|history|music|movie|art|festival)\b/i,
    kanjiRx: /[学校教師生本字書語文試試験習読文化歴史音楽映画絵祭]/,
  },
  {
    slug: "daily_life",
    textRx: /\b(nhà|phòng|cửa|bàn|ghế|giường|tủ|đèn|điện|chìa khóa|gia đình|bố|mẹ|anh|chị|em|con|bạn|vợ|chồng|người|tên|tuổi|sống|ở|dọn|rửa|tắm|giặt|home|house|room|door|table|chair|bed|lamp|key|family|father|mother|brother|sister|child|friend|husband|wife|person|name|live|clean|wash)\b/i,
    kanjiRx: /[家室屋部屋戸窓机椅子鍵両親父母兄姉弟妹子友夫妻人名住洗濯掃]/,
  },
  {
    slug: "emotions_mind",
    textRx: /\b(vui|buồn|ghét|thích|yêu|giận|lo|sợ|ngạc nhiên|hạnh phúc|nghĩ|nhớ|quên|biết|hiểu|muốn|hy vọng|tốt|xấu|đẹp|mới|cũ|lớn|nhỏ|nhanh|chậm|dễ|khó|quan trọng|an toàn|nguy hiểm|happy|sad|like|love|hate|angry|worry|afraid|surprise|think|remember|forget|know|understand|want|hope|good|bad|beautiful|new|old|big|small|fast|slow|easy|difficult|important)\b/i,
    kanjiRx: /[思感考忘覚知好嫌愛楽嬉悲怒怖驚大切新古大小早遅難易安全危険]/,
  },
];

export function classifyVocabularyTopic(input: {
  term: string;
  meaning_vi: string;
  part_of_speech?: string;
  han_viet?: string | null;
  example_vi?: string | null;
}): { topic_slug: string; topic_label_vi: string } {
  const text = `${input.meaning_vi} ${input.han_viet ?? ""} ${input.example_vi ?? ""}`.toLowerCase();

  for (const rule of TOPIC_RULES) {
    if (rule.textRx.test(text) || rule.kanjiRx.test(input.term)) {
      const meta = VOCAB_TOPICS.find((t) => t.slug === rule.slug)!;
      return { topic_slug: meta.slug, topic_label_vi: meta.label_vi };
    }
  }

  const fallback = VOCAB_TOPICS[VOCAB_TOPICS.length - 1];
  return {
    topic_slug: fallback.slug,
    topic_label_vi: fallback.label_vi,
  };
}
