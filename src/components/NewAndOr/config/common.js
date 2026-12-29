// 搬运自 cloudweb：treePrefixEnum / LeftType / EnglishPrefix 取自 cloudweb/src/config/common.js，
// diffColorMap 取自 cloudweb/src/components/config.js。四项常量原样搬运，不改值、不改名。
// 放在 NewAndOr 目录内而不是 src/config/，因为它们只被搬运层（NewAndOr 及其子组件）消费。

//树选择器中code拼接的前缀
export const treePrefixEnum = {
  ATTRIBUTE: 'attr',
  DECISION_INDICATOR: 'indicator',
  FEATURE: 'feature',
}
//左值类型
export const LeftType = {
  FEATURE: 'FEATURE',
  ATTRIBUTE: 'ATTRIBUTE',
  DI: 'DECISION_INDICATOR',
}

export const EnglishPrefix = [
  'A',
  'B',
  'C',
  'D',
  'E',
  'F',
  'G',
  'H',
  'I',
  'J',
  'K',
  'L',
  'M',
  'N',
  'O',
  'P',
  'Q',
  'R',
  'S',
  'T',
  'U',
  'V',
  'W',
  'X',
  'Y',
  'Z',
  'AA',
  'AB',
  'AC',
  'AD',
  'AE',
  'AF',
  'AG',
  'AH',
  'AI',
  'AJ',
  'AK',
  'AL',
  'AM',
  'AN',
  'AO',
  'AP',
  'AQ',
  'AR',
  'AS',
  'AT',
]

export const diffColorMap = {
  0: '#ff4d4f', //删除
  1: '#52c41a', //增加
  2: '#faad14', //修改
}
