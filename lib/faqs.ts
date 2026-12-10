import type { Locale } from "@/lib/locales";

export type FaqItem = { question: string; answer: string };
export type FaqSection = { title: string; items: FaqItem[] };

const content: Record<Locale, Record<string, FaqSection>> = {
  ru: {
    trainTickets: {
      title: "Частые вопросы о билетах на скоростные поезда",
      items: [
        { question: "Какие скоростные поезда курсируют по Узбекистану?", answer: "В Узбекистане для междугородних поездок используются скоростные поезда Afrosiyob и Hyundai Rotem. Они позволяют комфортно путешествовать между основными туристическими городами страны. Конкретный поезд зависит от выбранного направления." },
        { question: "Между какими городами можно путешествовать на скоростном поезде?", answer: "Железнодорожное сообщение позволяет путешествовать между Ташкентом, Самаркандом, Бухарой и Хивой. На StansTravel представлены основные направления, включая Ташкент — Самарканд, Самарканд — Бухара и Бухара — Хива, а также обратные маршруты." },
        { question: "Можно ли заказать билеты на поезд, если на официальном сайте нет свободных мест?", answer: "Да, наша команда может помочь организовать билеты, даже если на официальном сайте железных дорог нет доступных мест на нужную дату. Свяжитесь с нами, сообщите направление и дату поездки — мы проверим возможные варианты. Наличие мест не гарантируется до подтверждения." },
        { question: "Какие паспортные данные нужны для оформления железнодорожных билетов?", answer: "Для оформления билетов необходимы данные документа, удостоверяющего личность пассажира. Обычно требуются имя и фамилия, дата рождения, гражданство и номер паспорта. В некоторых случаях удобнее предоставить копию паспорта." },
        { question: "Можно ли заказать билеты на поезд вместе с экскурсией или трансфером?", answer: "Да, StansTravel может организовать железнодорожные билеты в рамках экскурсии или многодневного тура. Мы также можем согласовать трансфер до вокзала и встречу по прибытии, если эти услуги предусмотрены выбранной программой." },
        { question: "В чём разница между классами обслуживания в скоростных поездах?", answer: "Классы обслуживания отличаются уровнем комфорта, условиями размещения и дополнительными удобствами для пассажиров. Доступные варианты зависят от конкретного поезда и направления. При оформлении билетов мы поможем выбрать подходящий класс." },
      ],
    },
    excursions: {
      title: "Частые вопросы об экскурсиях",
      items: [
        { question: "Какие экскурсии можно посетить в Узбекистане?", answer: "StansTravel — команда местных профессиональных гидов Узбекистана. Мы проводим исторические, культурные, архитектурные, гастрономические и природные экскурсии по Самарканду, Бухаре, Хиве, Ташкенту и другим регионам страны." },
        { question: "Можно ли заказать индивидуальную экскурсию с гидом?", answer: "Да. Наши местные профессиональные гиды имеют действующие лицензии и знают историю, культуру и традиции Узбекистана изнутри. Индивидуальный формат позволяет знакомиться с достопримечательностями в удобном темпе и уделять больше времени тому, что интересно именно вам." },
        { question: "На каких языках проводятся экскурсии?", answer: "На сайте представлены экскурсии на русском и английском языках. При бронировании сообщите предпочтительный язык, чтобы мы могли согласовать подходящего гида." },
        { question: "Можно ли посетить несколько достопримечательностей за один день?", answer: "Да, многие наши экскурсии объединяют несколько достопримечательностей в одном маршруте. Например, за один день можно познакомиться с основными памятниками Самарканда или историческим центром Бухары. Состав программы зависит от продолжительности экскурсии." },
        { question: "Включён ли транспорт в стоимость экскурсии?", answer: "На многих экскурсиях транспорт уже включён в стоимость. Однако состав услуг отличается в зависимости от маршрута: информация о включённых и дополнительных расходах указана в описании каждой экскурсии." },
        { question: "Можно ли объединить экскурсию с поездкой в другой город?", answer: "Да, мы предлагаем маршруты, объединяющие экскурсии и переезды между городами. Например, можно отправиться из Самарканда в Бухару или из Ташкента в Самарканд с организацией железнодорожной поездки и экскурсионной программы." },
      ],
    },
    tours: {
      title: "Частые вопросы о многодневных турах",
      items: [
        { question: "Какие города Узбекистана можно посетить в многодневном туре?", answer: "Наши программы охватывают главные туристические города страны: Ташкент, Самарканд, Бухару и Хиву. В зависимости от маршрута путешествие также может включать пустыню Кызылкум, озеро Айдаркуль и другие интересные места Узбекистана." },
        { question: "Сколько дней рекомендуется выделить на путешествие по Узбекистану?", answer: "Продолжительность зависит от количества городов и выбранной программы. На StansTravel представлены маршруты продолжительностью от 2 до 6 дней. Для знакомства с несколькими историческими городами лучше выделить не менее 4–5 дней." },
        { question: "Являются ли туры индивидуальными или групповыми?", answer: "Формат зависит от конкретной программы. Многие многодневные маршруты организуются индивидуально, чтобы путешествовать в собственном темпе. Формат и условия указаны в описании выбранного тура." },
        { question: "Как организованы переезды между городами во время тура?", answer: "Для междугородних переездов мы используем скоростные поезда Afrosiyob и Hyundai Rotem там, где это предусмотрено маршрутом. Также организуем индивидуальные трансферы между гостиницами, вокзалами и достопримечательностями." },
        { question: "Включены ли проживание, питание и экскурсии в стоимость тура?", answer: "Состав услуг зависит от выбранной программы. В некоторых турах предусмотрены проживание, завтраки, экскурсии с местными профессиональными гидами, транспорт и железнодорожные билеты. Все включённые услуги перечислены в описании конкретного тура." },
        { question: "Можно ли изменить готовый маршрут и добавить дополнительные экскурсии?", answer: "Да, мы можем обсудить изменение маршрута с учётом ваших интересов и пожеланий. Можно согласовать дополнительные экскурсии, изменить продолжительность пребывания в городах или добавить трансферы. Все изменения предварительно согласовываются с командой StansTravel." },
      ],
    },
    transfers: {
      title: "Частые вопросы о трансферах",
      items: [
        { question: "Какие междугородние трансферы доступны в Узбекистане?", answer: "StansTravel организует индивидуальные автомобильные трансферы между Ташкентом, Самаркандом, Бухарой и Хивой. Также доступны поездки в Шахрисабз, Нурату, к озеру Айдаркуль, в Чимган и другие направления. Возможность конкретного маршрута уточняйте у нашей команды." },
        { question: "Можно ли заказать индивидуальный трансфер между городами?", answer: "Да, мы предлагаем частные трансферы на автомобиле или минивэне. Вы можете согласовать удобную дату, место отправления и конечный адрес. Транспорт подбирается с учётом количества пассажиров и доступности." },
        { question: "Сколько времени занимает поездка между основными городами Узбекистана?", answer: "Время в пути зависит от расстояния, дорожных условий и выбранного маршрута. Например, поездка на автомобиле между Ташкентом и Самаркандом обычно занимает около 4–5 часов, а между Самаркандом и Бухарой — около 4 часов. Фактическое время может меняться." },
        { question: "Можно ли организовать трансфер из аэропорта или железнодорожного вокзала?", answer: "Да, мы можем организовать встречу в аэропорту или на железнодорожном вокзале и доставить вас в гостиницу или по другому адресу. При заказе сообщите номер рейса или поезда и место прибытия." },
        { question: "Встречает ли водитель пассажиров с табличкой в аэропорту?", answer: "Формат встречи согласовывается заранее при бронировании трансфера. Мы подтвердим место встречи и сообщим, где будет ожидать водитель. Возможность встречи с именной табличкой необходимо согласовать отдельно." },
        { question: "Можно ли заказать трансфер с остановками по пути следования?", answer: "Да, маршрут с дополнительными остановками можно согласовать заранее. Это удобно, если вы хотите посетить интересные места по дороге или сделать фотографии. Возможность и стоимость таких остановок обсуждаются при бронировании." },
      ],
    },
    about: {
      title: "Частые вопросы о StansTravel",
      items: [
        { question: "Чем занимается StansTravel?", answer: "StansTravel — команда местных профессиональных гидов, родившихся и выросших в Узбекистане. Все наши гиды имеют профессиональную подготовку и действующие лицензии. Более 15 лет мы знакомим путешественников с историей, культурой и повседневной жизнью страны, а также помогаем организовать поездку: экскурсии, маршруты, транспорт, трансферы и железнодорожные билеты." },
        { question: "Все ли гиды StansTravel имеют лицензию?", answer: "Да. Каждый гид нашей команды имеет профессиональную подготовку и действующую лицензию. Это подтверждает квалификацию специалистов, которые знакомят гостей с историей и культурой Узбекистана." },
        { question: "Какой опыт у команды StansTravel?", answer: "Опыт нашей команды — более 15 лет. Мы родились и выросли в Узбекистане, хорошо знаем местную историю, культуру и традиции и помогаем путешественникам увидеть страну глазами местных жителей." },
        { question: "В каких регионах Узбекистана работает StansTravel?", answer: "Мы организуем путешествия по основным туристическим направлениям Узбекистана, включая Ташкент, Самарканд, Бухару и Хиву. Также доступны поездки в горные районы, пустыню Кызылкум и другие интересные места страны." },
        { question: "Можно ли заказать индивидуальное путешествие по Узбекистану?", answer: "Да, мы можем подготовить индивидуальную программу с учётом ваших дат, интересов и продолжительности поездки. Можно объединить несколько городов, экскурсии, скоростные поезда, гостиницы и трансферы в одном маршруте." },
        { question: "Как связаться с командой StansTravel для организации поездки?", answer: "Вы можете связаться с нами через WhatsApp или Telegram. Расскажите о планах путешествия, желаемых датах и количестве участников, и наша команда поможет подобрать подходящую программу." },
      ],
    },
  },
  en: {
    trainTickets: {
      title: "Frequently asked questions about high-speed train tickets",
      items: [
        { question: "Which high-speed trains operate in Uzbekistan?", answer: "Uzbekistan offers high-speed rail services, including Afrosiyob and Hyundai Rotem trains on selected routes. They provide a comfortable way to travel between the country's main tourist cities. The specific train depends on the route." },
        { question: "Which cities can I visit by high-speed train?", answer: "You can travel between Tashkent, Samarkand, Bukhara and Khiva by rail. StansTravel offers tickets for popular routes such as Tashkent–Samarkand, Samarkand–Bukhara and Bukhara–Khiva, as well as return journeys." },
        { question: "Can I book train tickets if the official website shows no availability?", answer: "Yes. Our team can help arrange tickets even when the official railway website shows no available seats for your preferred date. Contact us with your route and travel date so we can check possible options. Availability is not guaranteed until confirmed." },
        { question: "What passport details are required to book train tickets?", answer: "Passengers need to provide the details of their travel document. These usually include their full name, date of birth, citizenship and passport number. In some cases, providing a passport copy is more convenient." },
        { question: "Can I book train tickets together with a tour or transfer?", answer: "Yes. StansTravel can arrange train tickets as part of an excursion or multi-day tour. We can also coordinate transfers to the railway station and pickup upon arrival when these services are included in the selected programme." },
        { question: "What is the difference between train travel classes?", answer: "Travel classes differ in seating comfort, onboard conditions and additional passenger amenities. Available options depend on the train and route. Our team can help you choose the most suitable class when arranging your tickets." },
      ],
    },
    excursions: {
      title: "Frequently asked questions about excursions",
      items: [
        { question: "What types of excursions can I take in Uzbekistan?", answer: "StansTravel is a team of local professional guides in Uzbekistan. We lead historical, cultural, architectural, culinary and nature-based excursions in Samarkand, Bukhara, Khiva, Tashkent and other regions of the country." },
        { question: "Can I book a private excursion with a guide?", answer: "Yes. Our local professional guides hold valid licences and know Uzbekistan’s history, culture and traditions from the inside. A private excursion lets you explore at your own pace and spend more time on the places and stories that interest you most." },
        { question: "Which languages are available for excursions?", answer: "Our website features excursions in English and Russian. Please let us know your preferred language when booking so we can arrange a suitable guide." },
        { question: "Can I visit several attractions in one day?", answer: "Yes. Many of our excursions combine several attractions in a single itinerary. For example, you can explore Samarkand's main landmarks or discover Bukhara's historic centre in one day. The exact programme depends on the excursion duration." },
        { question: "Is transportation included in the excursion price?", answer: "Transportation is included in many of our excursions. However, the services covered vary by itinerary. Please check the included and excluded services listed on the individual excursion page." },
        { question: "Can I combine an excursion with a trip to another city?", answer: "Yes. We offer itineraries that combine sightseeing with intercity travel. For example, you can travel from Samarkand to Bukhara or from Tashkent to Samarkand with organized train tickets and a guided excursion." },
      ],
    },
    tours: {
      title: "Frequently asked questions about multi-day tours",
      items: [
        { question: "Which cities in Uzbekistan can I visit on a multi-day tour?", answer: "Our itineraries cover the country's main tourist destinations: Tashkent, Samarkand, Bukhara and Khiva. Depending on the route, your journey may also include the Kyzylkum Desert, Lake Aydarkul and other interesting places in Uzbekistan." },
        { question: "How many days should I allow for a trip around Uzbekistan?", answer: "The ideal duration depends on how many cities you wish to visit and the itinerary you choose. StansTravel offers programmes ranging from 2 to 6 days. We recommend allowing at least 4–5 days to explore several of Uzbekistan's historic cities." },
        { question: "Are the tours private or group-based?", answer: "The format depends on the specific programme. Many multi-day itineraries are arranged privately, allowing you to travel at your own pace. Please check the selected tour description for its format and conditions." },
        { question: "How is transportation between cities arranged during the tour?", answer: "We use Afrosiyob and Hyundai Rotem high-speed trains for intercity journeys where included in the itinerary. Private transfers are also arranged between hotels, railway stations and sightseeing locations." },
        { question: "Are accommodation, meals and excursions included in the tour price?", answer: "The included services depend on the selected programme. Some tours include accommodation, breakfasts, excursions with local professional guides, transportation and train tickets. The exact list is provided in each tour description." },
        { question: "Can I modify an existing itinerary or add extra excursions?", answer: "Yes. We can discuss itinerary changes based on your interests and preferences. Additional excursions, longer stays in certain cities or extra transfers can be arranged by prior agreement with the StansTravel team." },
      ],
    },
    transfers: {
      title: "Frequently asked questions about transfers",
      items: [
        { question: "Which intercity transfers are available in Uzbekistan?", answer: "StansTravel arranges private car transfers between Tashkent, Samarkand, Bukhara and Khiva. We also offer journeys to destinations such as Shakhrisabz, Nurata, Lake Aydarkul, Chimgan and other locations. Please contact our team to confirm a specific route." },
        { question: "Can I book a private transfer between cities?", answer: "Yes. We offer private transfers by car or minivan. You can arrange your preferred travel date, pickup location and destination directly with our team. The vehicle is selected according to the number of passengers and availability." },
        { question: "How long does it take to travel between Uzbekistan's main cities?", answer: "Travel time depends on the distance, road conditions and chosen route. A car journey between Tashkent and Samarkand usually takes around 4–5 hours, while Samarkand to Bukhara takes around 4 hours. Actual travel time may vary." },
        { question: "Can I arrange a transfer from an airport or railway station?", answer: "Yes. We can arrange pickup at an airport or railway station and take you to your hotel or another address. When booking, please provide your flight or train details and arrival location." },
        { question: "Will the driver meet me at the airport with a name sign?", answer: "Pickup arrangements are agreed in advance when booking your transfer. We will confirm the meeting point and explain where your driver will be waiting. A personalized name sign must be confirmed separately." },
        { question: "Can I arrange a transfer with stops along the way?", answer: "Yes. Additional stops can be included in your route by prior arrangement. This is convenient if you would like to visit interesting places or take photographs along the way. Availability and costs are discussed when booking." },
      ],
    },
    about: {
      title: "Frequently asked questions about StansTravel",
      items: [
        { question: "What does StansTravel specialize in?", answer: "StansTravel is a team of local professional guides, born and raised in Uzbekistan. Every guide on our team is professionally trained and holds a valid licence. For more than 15 years, we have helped travellers discover the country’s history, culture and everyday life, while coordinating excursions, itineraries, transport, transfers and train tickets." },
        { question: "Are all StansTravel guides licensed?", answer: "Yes. Every guide on our team is professionally trained and holds a valid licence. This confirms the qualifications of the specialists who introduce our guests to Uzbekistan’s history and culture." },
        { question: "How much experience does the StansTravel team have?", answer: "Our team has more than 15 years of experience. We were born and raised in Uzbekistan, know the country’s local history, culture and traditions, and help travellers see it through local eyes." },
        { question: "Which regions of Uzbekistan does StansTravel cover?", answer: "We organize trips to Uzbekistan's main tourist destinations, including Tashkent, Samarkand, Bukhara and Khiva. We also arrange journeys to mountain areas, the Kyzylkum Desert and other interesting destinations across the country." },
        { question: "Can I arrange a customized trip around Uzbekistan?", answer: "Yes. We can create a personalized itinerary based on your travel dates, interests and preferred duration. You can combine several cities, guided excursions, high-speed trains, hotel accommodation and private transfers in one journey." },
        { question: "How can I contact the StansTravel team to organize my trip?", answer: "You can contact us through WhatsApp or Telegram. Tell us about your travel plans, preferred dates and group size, and our team will help you choose a suitable programme." },
      ],
    },
  },
};

export function getFaqSection(locale: Locale, key: string): FaqSection {
  return content[locale][key] ?? { title: locale === "ru" ? "Частые вопросы" : "Frequently asked questions", items: [] };
}
