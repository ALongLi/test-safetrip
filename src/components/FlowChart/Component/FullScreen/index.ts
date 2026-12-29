
/**
 * 元素是否全屏
 * @param 目标元素
 */
export function isFull(el?: HTMLElement): boolean {
  return   el.className.indexOf('flowStrategyFull')>-1
}