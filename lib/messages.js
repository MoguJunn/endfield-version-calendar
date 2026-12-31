// Each row follows the order of the additional languages in the official guide.
export const languages = {
  zh: '简体中文', en: 'English', ja: '日本語', ko: '한국어', 'zh-TW': '繁體中文',
  es: 'Español', pt: 'Português', fr: 'Français', de: 'Deutsch', ru: 'Русский',
  it: 'Italiano', id: 'Bahasa Indonesia', th: 'ไทย', vi: 'Tiếng Việt',
};

export const translations = Object.fromEntries(Object.keys(languages).slice(2).map(lang => [lang, Object.create(null)]));
function row(key, values) {
  const list = values.split('|');
  if (list.length !== Object.keys(translations).length) throw new Error(`Invalid translation count: ${key}`);
  Object.values(translations).forEach((messages, i) => { messages[key] = list[i]; });
}

row('Endfield Calendar', 'エンドフィールド日程|엔드필드 일정|終末地版本日曆|Calendario|Calendário|Calendrier|Kalender|Календарь|Calendario|Kalender|ปฏิทิน|Lịch Endfield');
row('Info', '詳細|안내|說明|Info|Info|Infos|Info|Инфо|Info|Info|ข้อมูล|Chi tiết');
row('Gacha', 'スカウト|뽑기|抽卡主站|Gacha|Gacha|Gacha|Gacha|Наём|Gacha|Gacha|สุ่ม|Gacha');
row('Theme', 'テーマ|테마|主題|Tema|Tema|Thème|Design|Тема|Tema|Tema|ธีม|Giao diện');
row('System', 'システム|시스템|跟隨系統|Sistema|Sistema|Système|System|Системная|Sistema|Sistem|ระบบ|Hệ thống');
row('Light', 'ライト|라이트|淺色|Claro|Claro|Clair|Hell|Светлая|Chiaro|Terang|สว่าง|Sáng');
row('Dark', 'ダーク|다크|深色|Oscuro|Escuro|Sombre|Dunkel|Тёмная|Scuro|Gelap|มืด|Tối');
row('Connecting…', '接続中…|연결 중…|連線中…|Conectando…|Conectando…|Connexion…|Verbinden…|Подключение…|Connessione…|Menghubungkan…|กำลังเชื่อมต่อ…|Đang kết nối…');
row('Synced', '同期済み|동기화됨|已同步|Sincronizado|Sincronizado|Synchronisé|Synchronisiert|Синхронизировано|Sincronizzato|Tersinkron|ซิงค์แล้ว|Đã đồng bộ');
row('Partially synced', '一部同期|일부 동기화|部分同步|Sincronización parcial|Sincronização parcial|Synchro partielle|Teilweise synchronisiert|Частичная синхронизация|Sincronizzazione parziale|Sinkron sebagian|ซิงค์บางส่วน|Đồng bộ một phần');
row('Offline data', 'オフラインデータ|오프라인 데이터|離線資料|Datos locales|Dados locais|Données locales|Lokale Daten|Локальные данные|Dati locali|Data lokal|ข้อมูลออฟไลน์|Dữ liệu ngoại tuyến');
row('Version', 'バージョン|버전|版本|Versión|Versão|Version|Version|Версия|Versione|Versi|เวอร์ชัน|Phiên bản');
row('Version timeline', 'バージョン日程|버전 일정|版本時間軸|Cronograma|Cronograma|Chronologie|Zeitachse|Расписание версий|Cronologia|Linimasa|ไทม์ไลน์|Dòng thời gian');
row('Next milestone', '次の予定|다음 일정|下個節點|Próximo hito|Próximo marco|À venir|Nächster Termin|Далее|Prossima tappa|Jadwal berikutnya|กำหนดการถัดไป|Mốc tiếp theo');
row('Beijing', '北京時間|베이징 시간|北京時間|Pekín|Pequim|Pékin|Peking|Пекин|Pechino|Beijing|เวลาปักกิ่ง|Bắc Kinh');
row('Live', '開催中|진행 중|進行中|En curso|Em curso|En cours|Aktiv|Активно|In corso|Aktif|กำลังดำเนินอยู่|Đang diễn ra');
row('Upcoming', '開催予定|예정|即將開始|Próximos|Em breve|À venir|Demnächst|Скоро|In arrivo|Mendatang|เร็ว ๆ นี้|Sắp tới');
row('Ended', '終了|종료|已結束|Finalizado|Encerrado|Terminé|Beendet|Завершено|Concluso|Selesai|สิ้นสุดแล้ว|Đã kết thúc');
row('Phase', '進行状況|단계|階段|Fase|Fase|Phase|Phase|Этап|Fase|Fase|ช่วง|Giai đoạn');
row('First half', '前半|전반부|上半期|Primera mitad|Primeira metade|Première moitié|Erste Hälfte|Первая половина|Prima metà|Paruh pertama|ครึ่งแรก|Nửa đầu');
row('Second half', '後半|후반부|下半期|Segunda mitad|Segunda metade|Seconde moitié|Zweite Hälfte|Вторая половина|Seconda metà|Paruh kedua|ครึ่งหลัง|Nửa sau');
row('All', 'すべて|전체|全部|Todo|Tudo|Tout|Alle|Все|Tutti|Semua|ทั้งหมด|Tất cả');
row('Operators', 'スカウト|헤드헌팅|幹員尋訪|Reclutas|Talentos|Recrutement|Anwerbung|Наём|Talenti|Rekrutmen|สรรหา|Tuyển dụng');
row('Arsenal', '武庫申請|무기고|武庫申領|Arsenal|Arsenal|Arsenal|Arsenal|Арсенал|Arsenale|Arsenal|คลังแสง|Kho vũ khí');
row('Permanent', '常設|상시|常駐|Permanente|Permanente|Permanent|Dauerhaft|Постоянно|Permanente|Permanen|ถาวร|Vĩnh viễn');
row('Limited', '期間限定|기간 한정|限時|Temporal|Limitado|Limité|Befristet|Временно|A tempo|Terbatas|จำกัดเวลา|Giới hạn');
row('Update', '更新|업데이트|更新|Actualización|Atualização|Mise à jour|Update|Обновление|Aggiornamento|Pembaruan|อัปเดต|Cập nhật');
row('Row height', '行の高さ|행 높이|列高|Altura|Altura|Hauteur|Zeilenhöhe|Высота|Altezza|Tinggi|ความสูง|Chiều cao');
row('Auto', '自動|자동|自動|Auto|Auto|Auto|Auto|Авто|Auto|Auto|อัตโนมัติ|Tự động');
row('Zoom', '表示倍率|확대|縮放|Zoom|Zoom|Zoom|Zoom|Масштаб|Zoom|Zoom|ซูม|Thu phóng');
row('Fit version', '全期間|버전 전체|完整版本|Ver versión|Ver versão|Version entière|Einpassen|Вся версия|Versione intera|Satu versi|ทั้งเวอร์ชัน|Cả phiên bản');
row('Today', '今日|오늘|今天|Hoy|Hoje|Aujourd’hui|Heute|Сегодня|Oggi|Hari ini|วันนี้|Hôm nay');
row('Now', '現在|현재|現在|Ahora|Agora|Maintenant|Jetzt|Сейчас|Ora|Kini|ตอนนี้|Bây giờ');
row('Starts', '開始|시작|開始|Inicio|Início|Début|Start|Начало|Inizio|Mulai|เริ่ม|Bắt đầu');
row('Ends', '終了|종료|結束|Fin|Fim|Fin|Ende|Конец|Fine|Akhir|สิ้นสุด|Kết thúc');
row('TBA', '未発表|미정|待公布|Por anunciar|A anunciar|À confirmer|Offen|Не объявлено|Da annunciare|Belum diumumkan|รอประกาศ|Chưa công bố');
row('Starts in {time}', '開始まで{time}|시작까지 {time}|距開始 {time}|Empieza en {time}|Começa em {time}|Début dans {time}|Start in {time}|Начало через {time}|Inizia tra {time}|Mulai dalam {time}|เริ่มใน {time}|Bắt đầu sau {time}');
row('Ends in {time}', '終了まで{time}|종료까지 {time}|距結束 {time}|Termina en {time}|Termina em {time}|Fin dans {time}|Ende in {time}|Конец через {time}|Termina tra {time}|Berakhir dalam {time}|สิ้นสุดใน {time}|Kết thúc sau {time}');
row('{time} left', '残り{time}|{time} 남음|剩餘 {time}|Quedan {time}|Restam {time}|Reste {time}|Noch {time}|Осталось {time}|Restano {time}|Sisa {time}|เหลือ {time}|Còn {time}');
row('Banner rotation', 'スカウト更新時|헤드헌팅 교체 시|依尋訪輪換|Rotación|Rotação|Rotation|Wechsel|Ротация|Rotazione|Rotasi|รอบสรรหา|Đổi đợt');
row('banners', '件|개|個卡池|banners|banners|bannières|Banner|банн.|banner|banner|ตู้|banner');
row('No upcoming milestones', '次の予定はありません|예정된 일정 없음|暫無後續日程|Sin próximos eventos|Sem próximos eventos|Aucun événement prévu|Keine weiteren Termine|Нет предстоящих событий|Nessun evento previsto|Belum ada jadwal|ไม่มีกำหนดการถัดไป|Chưa có sự kiện mới');
row('Coming up', '今後の予定|다가오는 일정|接下來的日程|Próximos eventos|Próximos eventos|Prochains événements|Nächste Termine|Ближайшие события|Prossimi eventi|Segera hadir|กิจกรรมถัดไป|Sự kiện sắp tới');
row('Partial schedule', '一部掲載|일부 일정|部分日程|Calendario parcial|Calendário parcial|Calendrier partiel|Vorläufige Übersicht|Неполное расписание|Calendario parziale|Jadwal sebagian|กำหนดการบางส่วน|Lịch chưa đầy đủ');
row('More events will follow.', '日程は順次追加されます。|일정은 순차적으로 추가됩니다.|其他日程將陸續補充。|Se añadirán más eventos.|Mais eventos serão adicionados.|D’autres événements seront ajoutés.|Weitere Termine folgen.|Другие события будут добавлены позже.|Seguiranno altri eventi.|Jadwal akan terus diperbarui.|จะเพิ่มกิจกรรมอื่นในภายหลัง|Các sự kiện khác sẽ được bổ sung.');
row('Official CN schedule', '中国版公式日程|중국 서버 공식 일정|陸服官方日程|Calendario oficial de China|Calendário oficial da China|Calendrier officiel chinois|Offizieller CN-Kalender|Расписание китайского сервера|Calendario ufficiale cinese|Jadwal resmi CN|กำหนดการทางการเซิร์ฟเวอร์จีน|Lịch chính thức máy chủ Trung Quốc');
row('Original Chinese text', '中国語の原文|중국어 원문|簡體中文原文|Original en chino|Original em chinês|Original en chinois|Chinesischer Originaltext|Оригинал на китайском|Originale in cinese|Teks asli bahasa Mandarin|ต้นฉบับภาษาจีน|Bản gốc tiếng Trung');
row('Updated', '更新日時|업데이트|更新時間|Actualizado|Atualizado|Mis à jour|Aktualisiert|Обновлено|Aggiornato|Diperbarui|อัปเดต|Cập nhật');
row('Schedule notes', '日程について|일정 안내|日程說明|Notas|Observações|À propos|Hinweise|Примечания|Note|Catatan|หมายเหตุ|Ghi chú');
row('Scroll to pan', 'ホイールで移動|휠로 이동|滾輪平移|Rueda para mover|Rolar para mover|Molette pour défiler|Scrollen zum Verschieben|Прокрутка|Scorri per spostare|Gulir untuk geser|เลื่อนเพื่อดู|Cuộn để di chuyển');
row('Drag to scroll', 'ドラッグで移動|드래그로 이동|拖曳平移|Arrastra para mover|Arraste para mover|Faire glisser|Ziehen zum Scrollen|Перетащите|Trascina|Geser|ลากเพื่อเลื่อน|Kéo để cuộn');
row('or', 'または|또는|或|o|ou|ou|oder|или|o|atau|หรือ|hoặc');
row('+ wheel', '+ ホイール|+ 휠|+ 滾輪|+ rueda|+ rolagem|+ molette|+ Mausrad|+ колесо|+ rotella|+ gulir|+ ล้อเมาส์|+ cuộn');
row('Earlier', '前へ|이전|往前|Anterior|Anterior|Précédent|Zurück|Назад|Prima|Sebelumnya|ก่อนหน้า|Trước');
row('Later', '次へ|다음|往後|Siguiente|Próximo|Suivant|Weiter|Далее|Dopo|Berikutnya|ถัดไป|Sau');
row('Close', '閉じる|닫기|關閉|Cerrar|Fechar|Fermer|Schließen|Закрыть|Chiudi|Tutup|ปิด|Đóng');
row('Filter by category', '種類で絞り込む|분류별 필터|依類別篩選|Filtrar por categoría|Filtrar por categoria|Filtrer par catégorie|Nach Kategorie filtern|Фильтр по категории|Filtra per categoria|Filter kategori|กรองตามประเภท|Lọc theo loại');
row('Select version', 'バージョンを選択|버전 선택|選擇版本|Elegir versión|Escolher versão|Choisir la version|Version wählen|Выбрать версию|Seleziona versione|Pilih versi|เลือกเวอร์ชัน|Chọn phiên bản');
row('Public events API', 'イベント公開API|이벤트 공개 API|公開活動 API|API pública de eventos|API pública de eventos|API publique des événements|Öffentliche Event-API|Открытый API событий|API pubblica degli eventi|API acara publik|API กิจกรรมสาธารณะ|API sự kiện công khai');
row('Example', '使用例|예시|範例|Ejemplo|Exemplo|Exemple|Beispiel|Пример|Esempio|Contoh|ตัวอย่าง|Ví dụ');
row('Language', '言語|언어|語言|Idioma|Idioma|Langue|Sprache|Язык|Lingua|Bahasa|ภาษา|Ngôn ngữ');
row('Project links', '関連リンク|관련 링크|專案連結|Enlaces|Links|Liens|Projektlinks|Ссылки|Collegamenti|Tautan|ลิงก์|Liên kết');
row('No events match this filter.', '条件に合うイベントはありません。|필터에 맞는 이벤트가 없습니다.|沒有符合條件的活動。|No hay eventos con este filtro.|Nenhum evento para este filtro.|Aucun événement ne correspond au filtre.|Keine passenden Events.|Нет подходящих событий.|Nessun evento corrisponde al filtro.|Tidak ada acara yang cocok.|ไม่มีกิจกรรมที่ตรงกับตัวกรอง|Không có sự kiện phù hợp.');
row('Read-only, cross-origin access to the merged calendar data. No key required.', '統合された日程データをキーなしで取得できます。読み取り専用で、クロスオリジンに対応しています。|통합 일정 데이터를 키 없이 조회합니다. 읽기 전용이며 교차 출처 요청을 지원합니다.|可跨來源讀取整合後的日曆資料，唯讀且無需金鑰。|Datos consolidados del calendario de solo lectura. Admite acceso entre orígenes sin clave.|Dados consolidados do calendário disponíveis para leitura entre origens, sem chave.|Accès en lecture seule au calendrier consolidé, entre origines et sans clé.|Zusammengeführte Kalenderdaten sind ohne Schlüssel und ursprungsübergreifend lesbar.|Сводные данные календаря доступны только для чтения. Разрешены запросы с других доменов без ключа.|Accesso in sola lettura ai dati unificati del calendario, anche da altre origini e senza chiave.|Data kalender gabungan hanya dapat dibaca. Akses lintas asal tanpa kunci.|อ่านข้อมูลปฏิทินที่รวมแล้วได้จากหลายโดเมนโดยไม่ต้องใช้คีย์|Dữ liệu lịch tổng hợp chỉ cho phép đọc, hỗ trợ truy cập khác nguồn mà không cần khóa.');
row('Download OpenAPI 3.1 ↓', 'OpenAPI 3.1 をダウンロード ↓|OpenAPI 3.1 다운로드 ↓|下載 OpenAPI 3.1 ↓|Descargar OpenAPI 3.1 ↓|Baixar OpenAPI 3.1 ↓|Télécharger OpenAPI 3.1 ↓|OpenAPI 3.1 herunterladen ↓|Скачать OpenAPI 3.1 ↓|Scarica OpenAPI 3.1 ↓|Unduh OpenAPI 3.1 ↓|ดาวน์โหลด OpenAPI 3.1 ↓|Tải OpenAPI 3.1 ↓');
row('Returns all versions, events, headhunting banners and arsenal issues by default.', '既定では全バージョン、イベント、スカウト、武器庫の情報を返します。|기본적으로 모든 버전, 이벤트, 헤드헌팅 및 무기고 정보를 반환합니다.|預設傳回所有版本、活動、幹員尋訪與武庫申領。|Incluye todas las versiones, eventos, reclutamientos y suministros del arsenal de forma predeterminada.|Por padrão, retorna todas as versões, eventos, recrutamentos e itens do arsenal.|Par défaut, renvoie toutes les versions, les événements, les recrutements et les offres de l’arsenal.|Standardmäßig werden alle Versionen, Events, Anwerbungen und Arsenalangebote zurückgegeben.|По умолчанию возвращаются все версии, события, баннеры найма и поставки арсенала.|Per impostazione predefinita restituisce tutte le versioni, gli eventi, i reclutamenti e le offerte dell’arsenale.|Secara default mencakup semua versi, acara, rekrutmen dan penawaran persenjataan.|ค่าเริ่มต้นจะแสดงทุกเวอร์ชัน กิจกรรม การสรรหาและรายการคลังอาวุธ|Mặc định trả về tất cả phiên bản, sự kiện, đợt tuyển dụng và cung ứng vũ khí.');
row('Filter for live events in Version 5.', 'バージョン5の開催中のイベントに絞り込みます。|버전 5에서 진행 중인 이벤트만 조회합니다.|篩選版本 5 進行中的活動。|Filtra eventos activos de la versión 5.|Filtra eventos ativos da versão 5.|Filtre les événements en cours de la version 5.|Laufende Events der Version 5 filtern.|Текущие события версии 5.|Filtra gli eventi in corso della versione 5.|Filter acara aktif versi 5.|กรองกิจกรรมที่กำลังดำเนินอยู่ในเวอร์ชัน 5|Lọc sự kiện đang diễn ra ở phiên bản 5.');
row('Query parameters', 'クエリパラメータ|조회 매개변수|查詢參數|Parámetros|Parâmetros|Paramètres|Parameter|Параметры|Parametri|Parameter|พารามิเตอร์|Tham số');
row('Version number or key', 'バージョン番号またはキー|버전 번호 또는 키|版本號或識別碼|Número o clave de versión|Número ou chave da versão|Numéro ou clé de version|Versionsnummer oder Schlüssel|Номер или ключ версии|Numero o chiave di versione|Nomor atau kunci versi|หมายเลขหรือคีย์เวอร์ชัน|Số hoặc khóa phiên bản');
row('One or more categories', '1つ以上のカテゴリ|하나 이상의 분류|一個或多個活動類別|Una o más categorías|Uma ou mais categorias|Une ou plusieurs catégories|Eine oder mehrere Kategorien|Одна или несколько категорий|Una o più categorie|Satu atau beberapa kategori|หมวดหมู่อย่างน้อยหนึ่งรายการ|Một hoặc nhiều loại');
row('Time range with time zone', 'タイムゾーン付きの期間|시간대가 포함된 기간|含時區的時間範圍|Intervalo con zona horaria|Intervalo com fuso horário|Période avec fuseau horaire|Zeitraum mit Zeitzone|Период с часовым поясом|Intervallo con fuso orario|Rentang waktu dengan zona waktu|ช่วงเวลาพร้อมเขตเวลา|Khoảng thời gian kèm múi giờ');
row('Up to 60 function requests per IP per minute. Excess requests return HTTP 429. Successful responses may be cached for 60 seconds. Errors are never cached.', '1 IPあたり毎分60回まで。超過時はHTTP 429。成功時のみ60秒間キャッシュ可能です。|IP당 분당 최대 60회입니다. 초과 시 HTTP 429를 반환합니다. 성공 응답만 60초간 캐시할 수 있습니다.|每個 IP 每分鐘最多 60 次請求，超限傳回 HTTP 429。僅成功回應可快取 60 秒。|Máximo 60 solicitudes por IP y minuto. El exceso devuelve HTTP 429. Solo las respuestas correctas se pueden almacenar en caché durante 60 s.|Até 60 solicitações por IP por minuto. Exceder o limite retorna HTTP 429. Só respostas bem-sucedidas podem ficar em cache por 60 s.|60 requêtes par IP et par minute au maximum. Au-delà, HTTP 429. Seules les réponses réussies peuvent être mises en cache pendant 60 s.|Bis zu 60 Anfragen pro IP und Minute. Danach folgt HTTP 429. Nur erfolgreiche Antworten können 60 Sekunden zwischengespeichert werden.|До 60 запросов в минуту с одного IP. При превышении вернётся HTTP 429. Только успешные ответы могут кэшироваться на 60 секунд.|Massimo 60 richieste per IP al minuto. Oltre il limite si riceve HTTP 429. Solo le risposte riuscite possono essere memorizzate per 60 s.|Maksimal 60 permintaan per IP per menit. Jika melebihi batas, HTTP 429 dikembalikan. Hanya respons sukses yang dapat disimpan selama 60 detik.|สูงสุด 60 คำขอต่อ IP ต่อนาที เกินกำหนดจะได้รับ HTTP 429 แคชได้เฉพาะผลสำเร็จเป็นเวลา 60 วินาที|Tối đa 60 yêu cầu mỗi phút cho mỗi IP. Vượt giới hạn sẽ nhận HTTP 429. Chỉ phản hồi thành công mới được lưu đệm trong 60 giây.');
row('Credits', '初期の日程提供|초기 일정 제공|早期日程整理|Calendarios iniciales|Calendários iniciais|Premiers calendriers|Frühere Zeitpläne|Ранние расписания|Primi calendari|Jadwal awal|กำหนดการช่วงแรก|Lịch các phiên bản đầu');
row('· Shift + wheel to scroll vertically', '· Shift ＋ ホイールで縦移動|· Shift + 휠로 수직 이동|· Shift + 滾輪上下捲動|· Shift + rueda para desplazamiento vertical|· Shift + roda para rolar na vertical|· Maj + molette pour défiler verticalement|· Umschalt + Mausrad für vertikales Scrollen|· Shift + колёсико по вертикали|· Maiusc + rotella per scorrere in verticale|· Shift + roda untuk gulir vertikal|· Shift + ล้อเมาส์เพื่อเลื่อนขึ้นลง|· Shift + con lăn để cuộn dọc');
row('API reference (Chinese) →', 'API仕様（中国語）→|API 문서(중국어) →|API 文件（簡中）→|API (chino) →|API (chinês) →|API (chinois) →|API (Chinesisch) →|API (китайский) →|API (cinese) →|API (Mandarin) →|API (ภาษาจีน) →|API (tiếng Trung) →');
row('Schedule policy', '中国サーバーの北京時間（UTC+8）で表示します。一部の名称や要約は非公式訳です。常設コンテンツはバージョン終了後も利用できます。|중국 서버의 베이징 시간(UTC+8) 기준입니다. 일부 명칭과 요약은 비공식 번역입니다. 상시 콘텐츠는 버전 종료 후에도 이용할 수 있습니다.|採用陸服日程與北京時間（UTC+8）。部分名稱與摘要為非官方翻譯。常駐內容在版本結束後仍可使用。|Horario del servidor chino (UTC+8). Algunos nombres y resúmenes son traducciones no oficiales. El contenido permanente sigue disponible al finalizar la versión.|Horário do servidor chinês (UTC+8). Alguns nomes e resumos são traduções não oficiais. O conteúdo permanente continua disponível após o fim da versão.|Horaires du serveur chinois (UTC+8). Certains noms et résumés sont des traductions non officielles. Le contenu permanent reste disponible après la fin de la version.|Zeiten des chinesischen Servers (UTC+8). Einige Namen und Zusammenfassungen sind inoffiziell übersetzt. Dauerhafte Inhalte bleiben nach Versionsende verfügbar.|Расписание китайского сервера (UTC+8). Часть названий и описаний переведена неофициально. Постоянный контент доступен и после окончания версии.|Orari del server cinese (UTC+8). Alcuni nomi e riepiloghi sono traduzioni non ufficiali. I contenuti permanenti restano disponibili dopo la fine della versione.|Jadwal server Tiongkok (UTC+8). Beberapa nama dan ringkasan diterjemahkan secara tidak resmi. Konten permanen tetap tersedia setelah versi berakhir.|เวลาเซิร์ฟเวอร์จีน (UTC+8) ชื่อและคำอธิบายบางส่วนเป็นคำแปลที่ไม่เป็นทางการ เนื้อหาถาวรจะยังคงอยู่หลังสิ้นสุดเวอร์ชัน|Theo giờ máy chủ Trung Quốc (UTC+8). Một số tên và nội dung tóm tắt là bản dịch không chính thức. Nội dung vĩnh viễn vẫn có sau khi phiên bản kết thúc.');
