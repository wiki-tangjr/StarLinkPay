const { sequelize, Nickname } = require('./server/db');

const nicknames = [
  '拾光', 'Kevin', '奶油泡芙', 'Luna', '月色真美', 'Jason', '代码搬砖工', '归零', 'Sophie', '晚风微凉',
  'Leo', '星河鹭起', '梦想家', 'Bella', '快乐的小青蛙', '沉星', 'Allen', '孤勇者', '半杯薄荷糖', 'Chloe',
  '远方不远', '落日弥漫的橘', 'Steven', '浅酌', '清风徐来', 'Coco', '暴躁小萝莉', '此间少年', 'Ryan', '人间不值得',
  '雾隐', 'Grace', '一只大肥猫', '云端漫步', 'Eric', '努力搞钱', '不吃香菜', 'Daisy', '墨染', '顺其自然',
  'Fiona', '深海里的星星', '好运连连', '拂晓', 'Alice', '熬夜冠军', '夏天的风', 'Jack', '心向往之', '随风而行',
  'Sunny', '极简主义', '橘子汽水', 'Jerry', '平安喜乐', '碎月', 'Emma', '山河入梦', '吃不饱的猪', 'Andy',
  '保持理智', '青灯', 'Olivia', '这里的山路十八弯', '逐光', 'Tom', '小鱼干', '微醺时刻', 'Zoe', '风继续吹',
  '惊鸿', 'David', '柠檬精', '未来可期', 'Vicky', '云卷云舒', '离歌', '全村的希望', 'Peter', '温柔半两',
  '恰好心动', '栖迟', 'Sarah', '脆皮大学生', '往事随风', '春暖花开', '断桥', 'Ivy', '摸鱼大师', '眼里有星辰',
  '保持热爱', '弦音', 'Tony', '马路杀手', '诗和远方', 'Linda', '知足常乐', '予安', 'Michael', '幼儿园扛把子',
  '似水流年', 'Tina', '天道酬勤', '烟波', '没头脑', 'Alex', '浮光掠影', '万事如意', '破晓', 'Emily',
  '资深咸鱼', '岁月静好', '大器晚成', '寒潭', 'Betty', '快乐喷泉', '一叶知秋', 'Chris', '宁静致远', '孤影',
  '智商掉线', 'Cathy', '半城烟沙', '厚德载物', '潮汐', 'Daniel', '气质这块', '纸短情长', '顺风顺水', '枯叶',
  'Echo', '别理我', '南风知我意', '平常心', '乐多', 'Frank', '我还没醒', '浅笑安然', '勇往直前', '团子',
  'George', '反向走位', '醉清风', '乘风破浪', '啾啾', 'Helen', '我很忙', '繁花落尽', '执着', 'Iris',
  '栗子', '搬砖小哥', '且听风吟', '凯旋', 'Justin', '乖乖', '路边摊摊主', '烟雨平生', '进击的小强', '憨憨',
  'Judy', '单身狗粮', '孤芳自赏', '展翅', '闹闹', 'Ken', '我是一颗小豆芽', '暮色微凉', '超越', '旺仔',
  'Lily', '猪突猛进', '锦书', '奋斗者', 'Mark', '脆脆', '躺平人生', '离殇', '满格', 'Nancy',
  '萌酱', '半分清醒', '寻觅', 'Oscar', '冲鸭', '糖醋', '绝绝子', '守望', '锦鲤', 'Paul',
  '考拉', '这里的空气很清新', '清澈', '万事顺意', '胖虎', 'Rose', '低调的奢华', '灵犀', '加油站', '泡芙',
  'Sam', '奥特曼打怪兽', '阡陌', '奋斗中', '布丁', 'Taylor', '隔壁老王', '逍遥', '向阳而生', '嘟嘟',
  'Victor', '别cue我', '琴心', '努力鸭', '歪歪', 'Wendy', '精神小伙', '剑意', '追梦人', '甜筒',
  'Yoyo', '快乐星球', '寒烟', '不负韶华', '奶茶', 'Aaron', '不高兴', '墨韵', '向上爬', '果冻',
  '社会摇', '舒卷', 'Bonnie', '阳光灿烂', '朵朵', '帅到掉渣', '飞羽', 'Charles', '启航', '糯米',
  '贫民窟女孩', '凌云', 'Doris', '破茧成蝶', '卷卷', '五音不全', '沧海', '堅強', 'Edward',
  '麦兜', '这里的风景不错', '拾荒者', '自律', 'Flora', '哆啦', '别看我', '寻梦', '蜕变', '饭团',
  'Gigi', '又是新的一天', '卓越', '柚子', 'Henry', '带我去旅行', '稳赢', '仙草', 'Joy', '晚安世界',
  '巅峰', 'Kelly', 'Louis', 'Mandy', 'Nick', 'Owen', 'Penny', 'Quinn', 'Richard', 'Sherry',
  'Tiffany', 'Una', 'Vivian', 'William', 'Xavier', 'Yvonne', 'Zack'
];

async function importNicknames() {
  try {
    await sequelize.authenticate();
    console.log('✅ 数据库连接成功');

    // 直接使用 sequelize.query 执行 SQL
    // 先删除现有数据
    await sequelize.query('DELETE FROM nicknames');
    console.log('✅ 清空现有昵称数据');

    // 逐条插入
    let imported = 0;
    for (const name of nicknames) {
      await sequelize.query(
        'INSERT INTO nicknames (name, isUsed, usedBy, createdAt) VALUES (?, ?, ?, NOW())',
        { replacements: [name, false, null] }
      );
      imported++;
      if (imported % 50 === 0) {
        console.log(`✅ 已导入 ${imported}/${nicknames.length} 个昵称`);
      }
    }

    console.log(`✅ 成功导入全部 ${nicknames.length} 个昵称`);

    // 显示导入结果
    const [result] = await sequelize.query('SELECT COUNT(*) as count FROM nicknames');
    console.log(`📊 数据库中现有昵称总数: ${result[0].count}`);

    process.exit(0);
  } catch (error) {
    console.error('❌ 导入失败:', error.message);
    process.exit(1);
  }
}

importNicknames();
