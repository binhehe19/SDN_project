require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Category = require('../models/Category');
const Question = require('../models/Question');
const Exam = require('../models/Exam');
const Result = require('../models/Result');
const Progress = require('../models/Progress');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([
    User.deleteMany(),
    Category.deleteMany(),
    Question.deleteMany(),
    Exam.deleteMany(),
    Result.deleteMany(),
    Progress.deleteMany(),
  ]);

  await User.create([
    { username: 'admin', email: 'admin@gmail.com', password: '123456', role: 'admin' },
    { username: 'user', email: 'user@gmail.com', password: '123456' },
  ]);

  const cats = await Category.insertMany([
    { name: 'Khái niệm và quy tắc' },
    { name: 'Văn hóa giao thông' },
    { name: 'Kỹ thuật lái xe' },
    { name: 'Biển báo đường bộ' },
    { name: 'Sa hình' },
  ]);

  const [cConcept, cCulture, cTech, cSign, cDiagram] = cats.map((c) => c._id);

  const questions = await Question.insertMany([
    // Khái niệm và quy tắc (10 câu, 3 điểm liệt)
    {
      content: 'Phần đường xe chạy là gì?',
      answers: [
        'Là phần của đường bộ được sử dụng cho các phương tiện giao thông qua lại.',
        'Là phần của đường bộ được sử dụng cho các phương tiện giao thông qua lại, dải đất dọc hai bên đường để đảm bảo an toàn giao thông.',
      ],
      correctIndex: 0,
      category: cConcept,
      explanation: 'Phần đường xe chạy là phần của đường bộ được sử dụng cho phương tiện qua lại.',
    },
    {
      content: 'Người điều khiển phương tiện giao thông đường bộ mà trong cơ thể có chất ma túy có bị nghiêm cấm hay không?',
      answers: [
        'Bị nghiêm cấm.',
        'Không bị nghiêm cấm.',
        'Không bị nghiêm cấm, nếu có chất ma túy ở mức nhẹ.',
      ],
      correctIndex: 0,
      category: cConcept,
      isCritical: true,
      explanation: 'Nghiêm cấm điều khiển phương tiện khi trong cơ thể có chất ma túy.',
    },
    {
      content: 'Hành vi điều khiển xe cơ giới chạy quá tốc độ quy định, giành đường, vượt ẩu có bị nghiêm cấm hay không?',
      answers: ['Bị nghiêm cấm.', 'Bị nghiêm cấm tùy từng trường hợp.', 'Không bị nghiêm cấm.'],
      correctIndex: 0,
      category: cConcept,
      isCritical: true,
      explanation: 'Chạy quá tốc độ, giành đường, vượt ẩu là hành vi bị nghiêm cấm.',
    },
    {
      content: 'Người ngồi trên xe mô tô hai bánh, xe gắn máy phải đội mũ bảo hiểm có cài quai đúng quy cách khi nào?',
      answers: [
        'Khi tham gia giao thông đường bộ.',
        'Chỉ khi đi trên đường cao tốc.',
        'Chỉ khi trời mưa hoặc ban đêm.',
      ],
      correctIndex: 0,
      category: cConcept,
      isCritical: true,
      explanation: 'Mọi người ngồi trên xe mô tô, xe gắn máy tham gia giao thông đều phải đội mũ bảo hiểm cài quai đúng quy cách.',
    },
    {
      content: 'Làn đường là gì?',
      answers: [
        'Là một phần của phần đường xe chạy được chia theo chiều dọc của đường, sử dụng cho xe chạy.',
        'Là một phần của phần đường xe chạy được chia theo chiều dọc của đường, có bề rộng đủ cho xe chạy an toàn.',
        'Là đường cho xe ô tô chạy, dừng, đỗ an toàn.',
      ],
      correctIndex: 1,
      category: cConcept,
      explanation: 'Làn đường có bề rộng đủ cho xe chạy an toàn.',
    },
    {
      content: 'Khái niệm "khổ giới hạn của đường bộ" được hiểu như thế nào là đúng?',
      answers: [
        'Là khoảng trống có kích thước giới hạn về chiều cao, chiều rộng của đường, cầu, bến phà, hầm đường bộ để các xe kể cả hàng hóa xếp trên xe đi qua được an toàn.',
        'Là khoảng trống có kích thước giới hạn về chiều rộng của đường, cầu để các xe đi qua an toàn.',
        'Là khoảng trống có kích thước giới hạn về chiều cao của cầu, hầm đường bộ.',
      ],
      correctIndex: 0,
      category: cConcept,
      explanation: 'Khổ giới hạn gồm cả chiều cao và chiều rộng.',
    },
    {
      content: 'Phương tiện giao thông đường bộ di chuyển với tốc độ thấp hơn phải đi như thế nào?',
      answers: ['Đi về bên trái.', 'Đi về bên phải.', 'Đi ở giữa đường.'],
      correctIndex: 1,
      category: cConcept,
      explanation: 'Phương tiện đi tốc độ thấp hơn phải đi về bên phải theo chiều đi của mình.',
    },
    {
      content: 'Trên đường có nhiều làn đường cho xe đi cùng chiều được phân biệt bằng vạch kẻ phân làn đường, người điều khiển phương tiện phải cho xe đi như thế nào?',
      answers: [
        'Cho xe đi trên bất kỳ làn đường nào và chuyển làn bất cứ lúc nào.',
        'Phải cho xe đi trong một làn đường và chỉ được chuyển làn đường ở những nơi cho phép; khi chuyển làn phải có tín hiệu báo trước và bảo đảm an toàn.',
        'Phải đi ở làn đường bên trái ngoài cùng.',
      ],
      correctIndex: 1,
      category: cConcept,
      explanation: 'Chỉ được chuyển làn ở nơi cho phép, có tín hiệu báo trước và bảo đảm an toàn.',
    },
    {
      content: 'Tại nơi đường giao nhau không có báo hiệu đi theo vòng xuyến, người điều khiển phương tiện phải nhường đường như thế nào là đúng quy tắc giao thông?',
      answers: [
        'Phải nhường đường cho xe đi đến từ bên phải.',
        'Xe báo hiệu xin đường trước xe đó được đi trước.',
        'Phải nhường đường cho xe đi đến từ bên trái.',
      ],
      correctIndex: 0,
      category: cConcept,
      explanation: 'Không có vòng xuyến thì nhường đường cho xe đến từ bên phải.',
    },
    {
      content: 'Người đủ 16 tuổi được điều khiển các loại xe nào dưới đây?',
      answers: [
        'Xe mô tô 2 bánh có dung tích xi-lanh từ 50 cm3 trở lên.',
        'Xe gắn máy có dung tích xi-lanh dưới 50 cm3.',
        'Xe ô tô tải dưới 3,5 tấn.',
      ],
      correctIndex: 1,
      category: cConcept,
      explanation: 'Người đủ 16 tuổi trở lên được lái xe gắn máy dưới 50 cm3.',
    },

    // Văn hóa giao thông (4 câu, 1 điểm liệt)
    {
      content: 'Khi lái xe trong khu đô thị và đông dân cư trừ các khu vực có biển cấm sử dụng còi, người lái xe được sử dụng còi như thế nào?',
      answers: ['Từ 22 giờ đêm đến 5 giờ sáng.', 'Từ 5 giờ sáng đến 22 giờ tối.', 'Từ 23 giờ đêm đến 5 giờ sáng hôm sau.'],
      correctIndex: 1,
      category: cCulture,
      explanation: 'Chỉ được dùng còi từ 5 giờ sáng đến 22 giờ tối.',
    },
    {
      content: 'Khi xảy ra tai nạn giao thông, người lái xe và người có mặt tại hiện trường vụ tai nạn phải thực hiện các công việc gì dưới đây?',
      answers: [
        'Đặt các biển cảnh báo hoặc vật báo hiệu ở phía trước và phía sau hiện trường xảy ra tai nạn để cảnh báo; kiểm tra khả năng xảy ra hỏa hoạn.',
        'Bảo vệ hiện trường; giúp đỡ, cứu chữa kịp thời người bị nạn và báo ngay cho cơ quan công an, y tế.',
        'Cả hai ý trên đều đúng.',
      ],
      correctIndex: 2,
      category: cCulture,
      isCritical: true,
      explanation: 'Phải giữ nguyên hiện trường, cảnh báo nguy hiểm, cứu người bị nạn và báo cơ quan chức năng.',
    },
    {
      content: 'Người điều khiển phương tiện giao thông khi thấy có xe ưu tiên đang phát tín hiệu đi làm nhiệm vụ phải xử lý thế nào?',
      answers: [
        'Giảm tốc độ, đi sát lề đường bên phải hoặc dừng lại nhường đường.',
        'Tăng tốc độ để đi qua thật nhanh.',
        'Giữ nguyên tốc độ và đi bình thường.',
      ],
      correctIndex: 0,
      category: cCulture,
      explanation: 'Phải nhanh chóng giảm tốc độ, tránh hoặc dừng lại sát lề đường bên phải để nhường đường.',
    },
    {
      content: 'Hành vi nào dưới đây thể hiện văn hóa giao thông của người lái xe?',
      answers: [
        'Bấm còi liên tục khi đường ùn tắc.',
        'Nhường đường cho người đi bộ, người khuyết tật qua đường tại nơi có vạch kẻ đường.',
        'Bật đèn chiếu xa trong khu dân cư đông đúc.',
      ],
      correctIndex: 1,
      category: cCulture,
      explanation: 'Luôn nhường đường cho người đi bộ tại nơi có vạch kẻ đường.',
    },

    // Kỹ thuật lái xe (5 câu, 1 điểm liệt)
    {
      content: 'Khi điều khiển xe mô tô tay ga xuống đường dốc dài, độ dốc cao, người lái xe cần thực hiện các thao tác nào dưới đây để đảm bảo an toàn?',
      answers: [
        'Giữ tay ga ở mức độ phù hợp, sử dụng phanh trước và phanh sau để giảm tốc độ.',
        'Nhả hết tay ga, tắt động cơ, sử dụng phanh trước và phanh sau để giảm tốc độ.',
        'Sử dụng phanh trước để giảm tốc độ kết hợp với tắt chìa khóa điện của xe.',
      ],
      correctIndex: 0,
      category: cTech,
      isCritical: true,
      explanation: 'Không tắt máy khi xuống dốc; giữ ga phù hợp kết hợp cả phanh trước và phanh sau.',
    },
    {
      content: 'Khi quay đầu xe, người lái xe cần phải quan sát và thực hiện các thao tác nào để đảm bảo an toàn giao thông?',
      answers: [
        'Quan sát biển báo hiệu để biết nơi được phép quay đầu; quan sát kỹ địa hình nơi chọn để quay đầu; lựa chọn quỹ đạo quay đầu xe cho thích hợp; quay đầu xe với tốc độ thấp.',
        'Bật tín hiệu báo rẽ và quay đầu ngay lập tức.',
        'Chỉ quan sát phía trước khi quay đầu xe.',
      ],
      correctIndex: 0,
      category: cTech,
      explanation: 'Quan sát kỹ biển báo, địa hình, có tín hiệu và quay đầu ở tốc độ thấp.',
    },
    {
      content: 'Khi tránh xe đi ngược chiều, các xe phải nhường đường như thế nào là đúng quy tắc giao thông?',
      answers: [
        'Nơi đường hẹp chỉ đủ cho một xe chạy và có chỗ tránh xe thì xe nào ở gần chỗ tránh hơn phải vào vị trí tránh, nhường đường cho xe kia đi.',
        'Xe xuống dốc phải nhường đường cho xe đang lên dốc.',
        'Cả hai ý trên đều đúng.',
      ],
      correctIndex: 2,
      category: cTech,
      explanation: 'Xe gần chỗ tránh phải vào tránh; xe xuống dốc phải nhường xe đang lên dốc.',
    },
    {
      content: 'Khi tầm nhìn bị hạn chế bởi sương mù hoặc mưa to, người lái xe phải thực hiện thao tác nào?',
      answers: [
        'Tăng tốc độ, chạy gần xe trước để nhìn đèn hậu.',
        'Giảm tốc độ, chạy cách xa xe trước với khoảng cách an toàn, bật đèn sương mù hoặc đèn chiếu gần.',
        'Bật đèn chiếu xa và bấm còi liên tục.',
      ],
      correctIndex: 1,
      category: cTech,
      explanation: 'Giảm tốc, giữ khoảng cách an toàn và bật đèn chiếu gần/đèn sương mù.',
    },
    {
      content: 'Khi khởi hành ô tô sử dụng hộp số tự động cần thực hiện thao tác nào?',
      answers: [
        'Đạp bàn đạp phanh chân hết hành trình, bật khóa điện khởi động, chuyển cần số sang vị trí D hoặc R.',
        'Không cần đạp phanh, chuyển ngay cần số sang D.',
        'Kéo phanh tay rồi đạp mạnh bàn đạp ga.',
      ],
      correctIndex: 0,
      category: cTech,
      explanation: 'Luôn đạp giữ phanh chân khi khởi động và chuyển số.',
    },

    // Biển báo đường bộ (9 câu, 1 điểm liệt)
    {
      content: 'Biển báo hiệu có dạng hình tròn, viền đỏ, nền trắng, trên nền có hình vẽ màu đen là loại biển gì?',
      answers: ['Biển báo nguy hiểm.', 'Biển báo cấm.', 'Biển hiệu lệnh.'],
      correctIndex: 1,
      category: cSign,
      explanation: 'Biển báo cấm có dạng hình tròn, viền đỏ, nền trắng, hình vẽ màu đen.',
    },
    {
      content: 'Biển báo hiệu có dạng hình tam giác đều, viền đỏ, nền màu vàng, trên có hình vẽ màu đen là loại biển gì?',
      answers: ['Biển báo nguy hiểm.', 'Biển báo cấm.', 'Biển chỉ dẫn.'],
      correctIndex: 0,
      category: cSign,
      explanation: 'Hình tam giác đều viền đỏ nền vàng là biển báo nguy hiểm và cảnh báo.',
    },
    {
      content: 'Biển báo hiệu có dạng hình tròn, nền xanh lam, trên có hình vẽ màu trắng là loại biển gì?',
      answers: ['Biển báo cấm.', 'Biển chỉ dẫn.', 'Biển hiệu lệnh.'],
      correctIndex: 2,
      category: cSign,
      explanation: 'Hình tròn nền xanh lam, hình vẽ trắng là biển hiệu lệnh phải thi hành.',
    },
    {
      content: 'Biển nào báo hiệu "Đường cấm" (cấm tất cả các loại phương tiện đi lại cả hai hướng, trừ các xe ưu tiên theo luật định)?',
      answers: [
        'Biển hình tròn viền đỏ, nền trắng ở giữa không có hình vẽ.',
        'Biển hình tròn nền đỏ, ở giữa có gạch ngang màu trắng.',
        'Biển hình tròn viền đỏ, nền xanh có một gạch chéo.',
      ],
      correctIndex: 0,
      category: cSign,
      explanation: 'Biển P.101 "Đường cấm" là vòng tròn viền đỏ, nền trắng trống.',
    },
    {
      content: 'Biển báo "Cấm đi ngược chiều" có đặc điểm nhận dạng nào dưới đây?',
      answers: [
        'Hình tròn nền đỏ, có một gạch ngang màu trắng ở giữa.',
        'Hình tròn viền đỏ, nền trắng có mũi tên đen.',
        'Hình vuông nền xanh có mũi tên trắng.',
      ],
      correctIndex: 0,
      category: cSign,
      isCritical: true,
      explanation: 'Biển P.102 "Cấm đi ngược chiều" có nền đỏ và một gạch ngang trắng.',
    },
    {
      content: 'Biển báo "Cấm rẽ trái" có cấm quay đầu xe hay không (theo quy chuẩn hiện hành QCVN 41:2019)?',
      answers: [
        'Cấm cả rẽ trái và quay đầu xe.',
        'Chỉ cấm rẽ trái, không cấm quay đầu xe.',
        'Chỉ cấm quay đầu xe.',
      ],
      correctIndex: 1,
      category: cSign,
      explanation: 'Theo QCVN 41:2019, biển P.123a cấm rẽ trái không cấm quay đầu xe.',
    },
    {
      content: 'Khi gặp biển "Stop" (hình bát giác đều nền đỏ chữ STOP màu trắng), người lái xe phải xử lý thế nào?',
      answers: [
        'Giảm tốc độ và quan sát, nếu không có xe cắt ngang thì đi tiếp.',
        'Bắt buộc phải dừng lại trước vạch dừng, chỉ được đi tiếp khi bảo đảm an toàn.',
        'Chỉ dừng lại khi có cảnh sát giao thông.',
      ],
      correctIndex: 1,
      category: cSign,
      explanation: 'Biển R.122 buộc mọi xe phải dừng lại trước vạch dừng.',
    },
    {
      content: 'Khi gặp biển "Cấm vượt", người điều khiển xe mô tô hai bánh có được phép vượt xe ô tô con không?',
      answers: [
        'Được phép vượt vì mô tô nhỏ hơn.',
        'Không được phép vượt.',
        'Được vượt nếu đi vào ban ngày.',
      ],
      correctIndex: 1,
      category: cSign,
      explanation: 'Biển P.125 cấm tất cả các loại xe cơ giới vượt nhau.',
    },
    {
      content: 'Vạch kẻ đường màu vàng nét đứt dùng để làm gì?',
      answers: [
        'Phân chia hai chiều xe chạy ngược chiều, xe được phép cắt qua để sử dụng làn ngược chiều từ cả hai phía.',
        'Phân chia các làn xe chạy cùng chiều.',
        'Cấm các xe đè lên vạch.',
      ],
      correctIndex: 0,
      category: cSign,
      explanation: 'Vạch vàng nét đứt phân chia hai chiều ngược chiều, được phép cắt qua khi an toàn.',
    },

    // Sa hình (7 câu, 1 điểm liệt)
    {
      content: 'Thứ tự các xe đi như thế nào là đúng quy tắc giao thông tại ngã tư không có vòng xuyến: Xe cứu thương đang phát tín hiệu ưu tiên, xe công an không phát tín hiệu, xe con?',
      answers: [
        'Xe cứu thương -> Xe công an -> Xe con.',
        'Xe công an -> Xe cứu thương -> Xe con.',
        'Tùy xe nào đến trước đi trước.',
      ],
      correctIndex: 0,
      category: cDiagram,
      explanation: 'Xe ưu tiên đang phát tín hiệu được đi trước theo thứ tự luật định.',
    },
    {
      content: 'Tại nơi đường giao nhau có báo hiệu đi theo vòng xuyến, người điều khiển phương tiện phải nhường đường cho xe nào?',
      answers: [
        'Xe đi đến từ bên phải.',
        'Xe đi đến từ bên trái.',
        'Xe có trọng tải nhỏ hơn.',
      ],
      correctIndex: 1,
      category: cDiagram,
      explanation: 'Có báo hiệu đi theo vòng xuyến thì nhường đường cho xe đi bên trái.',
    },
    {
      content: 'Tại ngã tư có xe đã vào trong giao lộ và xe đang chuẩn bị vào giao lộ, xe nào được quyền đi trước?',
      answers: [
        'Xe đã vào trong giao lộ được quyền đi trước.',
        'Xe bên phải được đi trước.',
        'Xe tải được đi trước.',
      ],
      correctIndex: 0,
      category: cDiagram,
      explanation: 'Thứ tự 1 trong 5 bước giải sa hình: xe đã vào giao lộ đi trước.',
    },
    {
      content: 'Tại đường giao nhau cùng cấp giữa đường sắt và đường bộ không có rào chắn, khi có tàu hỏa đang tiến tới, xe nào được quyền đi trước?',
      answers: [
        'Xe cứu hỏa đang hú còi.',
        'Phương tiện giao thông đường sắt (tàu hỏa).',
        'Xe ô tô con đến trước.',
      ],
      correctIndex: 1,
      category: cDiagram,
      isCritical: true,
      explanation: 'Phương tiện đường sắt luôn được ưu tiên đi trước tại đường ngang giao cắt.',
    },
    {
      content: 'Tại ngã tư đồng cấp, xe A rẽ phải, xe B đi thẳng, xe C rẽ trái (các xe cùng đến từ một hướng hoặc không vướng bên phải). Thứ tự ưu tiên hướng đi là gì?',
      answers: [
        'Rẽ trái -> Đi thẳng -> Rẽ phải.',
        'Rẽ phải -> Đi thẳng -> Rẽ trái.',
        'Đi thẳng -> Rẽ phải -> Rẽ trái.',
      ],
      correctIndex: 1,
      category: cDiagram,
      explanation: 'Theo quy tắc hướng đi ưu tiên tại ngã tư đồng cấp: rẽ phải, đi thẳng, rẽ trái.',
    },
    {
      content: 'Khi đèn tín hiệu giao thông chuyển sang màu vàng nhấp nháy, người điều khiển phương tiện phải đi như thế nào?',
      answers: [
        'Dừng lại trước vạch dừng.',
        'Được đi nhưng phải giảm tốc độ, chú ý quan sát, nhường đường cho người đi bộ qua đường.',
        'Tăng tốc đi nhanh qua ngã tư.',
      ],
      correctIndex: 1,
      category: cDiagram,
      explanation: 'Đèn vàng nhấp nháy báo hiệu được đi nhưng phải giảm tốc độ và chú ý quan sát.',
    },
    {
      content: 'Người lái xe gặp biển báo "Giao nhau với đường ưu tiên" (tam giác ngược) phải xử lý như thế nào?',
      answers: [
        'Được quyền đi trước qua nơi giao nhau.',
        'Phải nhường đường cho xe đi trên đường ưu tiên từ bất kỳ hướng nào tới.',
        'Chỉ nhường xe đến từ bên phải.',
      ],
      correctIndex: 1,
      category: cDiagram,
      explanation: 'Gặp biển W.208 phải nhường đường cho xe trên đường ưu tiên từ mọi hướng.',
    },
  ]);

  await Exam.create({
    title: 'Đề thi thử cố định số 1',
    questions: questions.slice(0, 25).map((q) => q._id),
    duration: 19,
    passScore: 21,
    type: 'fixed',
    isActive: true,
  });

  console.log(`Seed xong ${questions.length} câu hỏi & 1 đề cố định. Admin: admin@gmail.com / 123456`);
  await mongoose.disconnect();
})();
