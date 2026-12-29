import nfesShark from '@ctrip/nfes-shark/stream'

/**
 * @description 获取skark数据,传了key取特定的，不传取所有
 * @param {string} key  特定key翻译
 * @param  {array} args  占位符，用于替换参数
 * @returns {string|object} 翻译结果或者翻译结果对象
 */
export const translate = (key, args = []) => {
  const rawText = nfesShark.get(key)
  if (args.length > 0) {
    return rawText.replace(/\{(\d+)\}/g, function (match, number) {
      return typeof args[number] != 'undefined' ? args[number] : match
    })
  }
  return rawText
}
