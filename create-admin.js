const { Sequelize, DataTypes } = require('sequelize');
require('dotenv').config();

const sequelize = new Sequelize(
    process.env.DB_NAME || 'douyin_recharge',
    process.env.DB_USER || 'root',
    process.env.DB_PASSWORD || 'root',
    {
        host: process.env.DB_HOST || '127.0.0.1',
        port: process.env.DB_PORT || 3306,
        dialect: 'mysql',
        logging: false
    }
);

const User = sequelize.define('users', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    username: { type: DataTypes.STRING(191), allowNull: false, unique: true },
    password: { type: DataTypes.STRING, allowNull: false },
    role: { type: DataTypes.ENUM('user', 'admin', 'agent'), defaultValue: 'user' }
}, { timestamps: false, freezeTableName: true });

(async () => {
    try {
        await sequelize.authenticate();
        console.log('✅ 数据库连接成功');

        // 检查是否已存在
        const existing = await User.findOne({ where: { username: 'admin' } });
        if (existing) {
            console.log('⚠️ 管理员账号已存在');
            console.log('   用户名: admin');
            console.log('   密码: admin123');
        } else {
            // 创建管理员账号
            const admin = await User.create({
                username: 'admin',
                password: 'admin123',
                role: 'admin'
            });

            console.log('✅ 管理员账号创建成功');
            console.log('   用户名: admin');
            console.log('   密码: admin123');
        }

        await sequelize.close();
    } catch (error) {
        console.error('❌ 错误:', error.message);
        process.exit(1);
    }
})();
