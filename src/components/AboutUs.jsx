import React from 'react';
import { Shield, Zap, Award, Users, Heart, Target } from 'lucide-react';
import { useConfig } from '../context/ConfigContext';
import '../styles/glass.css';

const AboutUs = () => {
  const { footerConfig } = useConfig();
  const brandName = `${footerConfig?.brandName1 || 'StarLink'}${footerConfig?.brandName2 || 'Pay'}`;

  const features = [
    {
      icon: Shield,
      title: "安全保障",
      description: "采用企业级加密技术，资金流向透明可查，官方直充渠道，确保您的账号财产安全无忧。"
    },
    {
      icon: Zap,
      title: "极速到账",
      description: "全自动化充值系统，7x24小时全天候服务，下单后系统自动处理，平均到账时间小于3分钟。"
    },
    {
      icon: Award,
      title: "官方授权",
      description: "拥有正规充值渠道授权，拒绝黑卡、拒绝退款卡，每一笔充值都经得起官方验证。"
    },
    {
      icon: Heart,
      title: "贴心服务",
      description: "专业客服团队全天在线，为您解答充值过程中的任何疑问，售后无忧，让您充值更放心。"
    }
  ];

  const stats = [
    { value: "100W+", label: "累计服务用户" },
    { value: "99.9%", label: "充值成功率" },
    { value: "3min", label: "平均到账时间" },
    { value: "24/7", label: "全天候支持" }
  ];

  return (
    <section id="about" className="py-20 md:py-32 relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 -left-20 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl"></div>
      </div>

      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-8 relative z-10">
        {/* Header */}
        <div className="text-center mb-16 md:mb-24">
          <span className="inline-block py-1 px-3 rounded-full bg-blue-500/10 text-blue-400 text-xs font-bold tracking-widest uppercase mb-4 border border-blue-500/20">
            About Us
          </span>
          <h2 className="text-3xl md:text-5xl font-black text-[var(--glass-text-primary)] mb-6 tracking-tight">
            关于<span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-blue-600 mx-2">{brandName}</span>
          </h2>
          <div className="w-24 h-1.5 bg-gradient-to-r from-blue-400 to-blue-600 rounded-full mx-auto mb-8"></div>
          <p className="max-w-2xl mx-auto text-[var(--glass-text-secondary)] text-lg leading-relaxed">
            我们致力于为全球用户提供安全、便捷、实惠的数字娱乐充值服务。作为专业的娱乐直播折扣充值平台，我们通过技术创新和渠道优化，让您的每一次充值都更具价值。
          </p>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 md:gap-20 items-center mb-20">
          {/* Left: Image/Visual */}
          <div className="relative group">
            <div className="absolute -inset-4 bg-gradient-to-r from-blue-500 to-blue-600 rounded-2xl blur-xl opacity-20 group-hover:opacity-40 transition duration-1000"></div>
            <div className="relative glass p-8 md:p-10 overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl -mr-32 -mt-32"></div>
              
              <div className="space-y-8">
                <div className="flex items-start space-x-4">
                  <div className="p-3 bg-blue-500/20 rounded-lg text-blue-400 mt-1">
                    <Target size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-[var(--glass-text-primary)] mb-2">我们的使命</h3>
                    <p className="text-[var(--glass-text-secondary)] leading-relaxed">
                      打破地域限制，消除价格壁垒。我们希望通过高效的数字化服务，连接全球华人与国内优质数字内容，让快乐不再有国界。
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-4">
                  <div className="p-3 bg-blue-500/20 rounded-lg text-blue-400 mt-1">
                    <Users size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-[var(--glass-text-primary)] mb-2">我们的愿景</h3>
                    <p className="text-[var(--glass-text-secondary)] leading-relaxed">
                      成为全球最受信赖的数字商品服务商，建立一个透明、公正、高效的数字交易生态系统，服务千万级用户。
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Features Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {features.map((feature, index) => (
              <div 
                key={index} 
                className="glass hover:bg-white/5 border border-[var(--glass-border-outer)] p-6 rounded-2xl transition-all duration-300 hover:-translate-y-1 group"
              >
                <div className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center text-blue-400 mb-4 group-hover:scale-110 transition-transform duration-300 border border-[var(--glass-border-inner)] shadow-lg">
                  <feature.icon size={24} />
                </div>
                <h3 className="text-lg font-bold text-[var(--glass-text-primary)] mb-2 group-hover:text-blue-400 transition-colors">{feature.title}</h3>
                <p className="text-sm text-[var(--glass-text-secondary)] leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Stats Section */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 py-10 border-t border-[var(--glass-border-inner)]">
          {stats.map((stat, index) => (
            <div key={index} className="text-center group">
              <div className="text-3xl md:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-br from-[var(--glass-text-primary)] to-[var(--glass-text-secondary)] mb-2 group-hover:from-blue-400 group-hover:to-blue-500 transition-all duration-300">
                {stat.value}
              </div>
              <div className="text-sm text-[var(--glass-text-secondary)] uppercase tracking-wider font-medium">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default AboutUs;
