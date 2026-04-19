/**
 * Clash 配置文件覆写脚本
 * 功能：
 * 1. 按照国家分组，每个国家组自带隐藏的”自动测速”选项。
 * 2. “默认”组最上方显示各国家自动测速，方便切换。
 * 3. 所有没有规则的网站（漏网之鱼）全部强制走”默认”策略组。
 */

function main(config) {
  if (!config.proxies || config.proxies.length === 0) {
    return config;
  }

  const proxyNames = config.proxies.map(p => p.name);

  // 1. 定义国家/地区的基础名称和正则表达式
  const regions = [
    { name: '🇭🇰 香港', regex: /港|HK|Hong|Kong|HGC|WTT|CMI/i },
    { name: '🇹🇼 台湾', regex: /台|TW|Taiwan/i },
    { name: '🇯🇵 日本', regex: /日|JP|Japan/i },
    { name: '🇸🇬 新加坡', regex: /新|SG|Singapore|狮城/i },
    { name: '🇺🇸 美国', regex: /美|US|United States|America/i },
    { name: '🇰🇷 韩国', regex: /韩|KR|Korea/i },
    { name: '🇬🇧 英国', regex: /英|UK|United Kingdom|Britain/i },
    { name: '🇪🇺 欧洲', regex: /德|法|欧|EU|Germany|France/i }
  ];

  const newGroups = [];
  const allMatchedProxies = []; // 用于收集所有被识别的节点
  const regionAutoNames = []; // 收集各个国家的自动测速组名称

  // 2. 遍历匹配节点，生成隐藏的自动组和可见的手动组
  regions.forEach(region => {
    const matchedProxies = proxyNames.filter(name => region.regex.test(name));
    
    if (matchedProxies.length > 0) {
      const autoName = `${region.name}自动`;
      const selectName = `${region.name}节点`;

      // a. 创建自动测速组 (隐藏)
      newGroups.push({
        name: autoName,
        type: 'url-test',
        url: 'http://www.gstatic.com/generate_204',
        interval: 300,
        tolerance: 50,
        proxies: matchedProxies,
        hidden: true // 隐藏，保持面板干净
      });

      // b. 创建该国家的可见选择组
      newGroups.push({
        name: selectName,
        type: 'select',
        proxies: [autoName, ...matchedProxies]
      });

      // 收集所有匹配的节点
      allMatchedProxies.push(...matchedProxies);
      regionAutoNames.push(autoName);
    }
  });

  if (!config['proxy-groups']) {
    config['proxy-groups'] = [];
  }

  // 3. 创建“默认”组，改为 select 类型，把各国家自动测速组放在最上面
  const defaultGroup = {
    name: '默认',
    type: 'select',
    proxies: regionAutoNames.length > 0 ? [...regionAutoNames, ...allMatchedProxies] : proxyNames
  };

  // 4. 将新建的组插入配置的最前面
  config['proxy-groups'].unshift(defaultGroup, ...newGroups);

  // 5. 确保原有默认组也包含“默认”
  const defaultGroupNames = ['PROXY', '节点选择', 'Proxy', 'Manual', '手动切换', '🚀 节点选择', '自动选择'];
  config['proxy-groups'].forEach(group => {
    if (defaultGroupNames.includes(group.name) && group.type !== 'url-test') {
       if (!group.proxies.includes(defaultGroup.name)) {
          group.proxies.unshift(defaultGroup.name);
       }
    }
  });

  // 6. 处理兜底规则：让所有没匹配到规则的网站走”默认”
  if (!config.rules) {
    config.rules = [];
  }
  // 先把机场原有的兜底规则（MATCH 或 FINAL）全部删掉
  config.rules = config.rules.filter(rule => !rule.startsWith('MATCH,') && !rule.startsWith('FINAL,'));
  // 然后在所有规则的最后一行加上我们自己的兜底规则
  config.rules.push(`MATCH,默认`);

  return config;
}