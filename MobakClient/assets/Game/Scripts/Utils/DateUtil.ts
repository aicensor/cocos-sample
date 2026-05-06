/**
 * 日期工具类
 */
export class DateUtil {

	/**
	 * 时间戳转时间
	 * @param timestamp 秒
	 * @returns 
	 */
	public static getDate(timestamp: number): string {
		var now = new Date(timestamp * 1000),
			y = now.getFullYear(),
			m = now.getMonth() + 1,
			d = now.getDate();
		// return y + "-" + (m < 10 ? "0" + m : m) + "-" + (d < 10 ? "0" + d : d) + " " + now.toTimeString().substring(0, 8);
		return (m < 10 ? "0" + m : m) + "-" + (d < 10 ? "0" + d : d) + " " + now.toTimeString().substring(0, 8);
	}

	public static getCustomDate(timestamp: number): string {
		// var now = new Date(timestamp * 1000),
		// 	y = now.getFullYear(),
		// 	m = now.getMonth() + 1,
		// 	d = now.getDate();
		// // return y + "-" + (m < 10 ? "0" + m : m) + "-" + (d < 10 ? "0" + d : d) + " " + now.toTimeString().substring(0, 8);
		// return (m < 10 ? m : m) + "A" + (d < 10 ? d : d) + "A";

		return Math.round(timestamp/(24*3600000)) + "A";
	}
	
	public static getCustomDate2(timestamp: number): string {
		// var now = new Date(timestamp * 1000),
		// 	y = now.getFullYear(),
		// 	m = now.getMonth() + 1,
		// 	d = now.getDate();
		// // return y + "-" + (m < 10 ? "0" + m : m) + "-" + (d < 10 ? "0" + d : d) + " " + now.toTimeString().substring(0, 8);
		// return (m < 10 ? m : m) + "A" + (d < 10 ? d : d) + "A";

		return Math.round(timestamp/(24*3600000)) + "";
	}

	/**
	 * 秒数转分秒显示
	 * @param seconds 
	 * @returns 
	 */
	public static convertSecondsToMS(seconds): string {
		// var hours = Math.floor(seconds / 3600);
		var minutes = Math.floor((seconds % 3600) / 60);
		var remainingSeconds = Math.floor(seconds % 60);
		var result = '';
		if (minutes < 10) {
			result += '0' + minutes;
		} else {
			result += minutes;
		}
		result += ':'
		if (remainingSeconds < 10) {
			result += '0' + remainingSeconds;
		} else {
			result += remainingSeconds;
		}
		return result;
	}

	/**
	 * 毫秒转时分秒
	 * @param milliseconds 毫秒
	 * @returns 
	 */
	public static millisecondsFormatTime(milliseconds:number):string {
		let seconds = Math.floor(milliseconds / 1000);
		let minutes = Math.floor(seconds / 60);
		let hours = Math.floor(minutes / 60);
	   
		let remainingSeconds = seconds % 60;
		let remainingMinutes = minutes % 60;
	   
		let hoursStr = this.timeHandle(hours);
		let remainingMinutesStr = this.timeHandle(remainingMinutes);
		let remainingSecondsStr = this.timeHandle(remainingSeconds);
		return `${hoursStr}:${remainingMinutesStr}:${remainingSecondsStr}`;
	}

	/**
	 * 时间处理
	 * @param num 
	 * @returns 
	 */
	private static timeHandle(num:number):string{
      return num < 10 ? '0'+num : ''+num;
	}
}