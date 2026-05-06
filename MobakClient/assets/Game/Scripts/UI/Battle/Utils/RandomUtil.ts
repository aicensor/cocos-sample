import { random } from "cc";

/**
 * 按照随机数种子的随机数类
 */
export class RandomUtil{

    public static seed:number=5;
    /**
     * 获取一个区间的随机数（注意此方法是战斗中用的，非战斗功能勿用）
     * @param $from 最小值
     * @param $end 最大值
     * @returns {number}
     */
    public static limitBattle($from:number, $end:number):number {
        $from = Math.min($from, $end);
        $end = Math.max($from, $end);
        // var range:number = $end - $from;
        // return $from + Math.random() * range;

        this.seed = (this.seed * 9301 + 49297) % 233280;
        var rnd = this.seed / 233280.0;
        return  $from + rnd * ($end - $from) ;  
    }

    /**
     * 获取一个区间的随机数(整数)（注意此方法是战斗中用的，非战斗功能勿用）
     * @param $from 最小值
     * @param $end 最大值
     * @returns {number}
     */
    public static limitIntegerBattle($from:number, $end:number):number {
        return Math.round(this.limitBattle($from, $end));
    }

    /**
     * 在一个数组中随机获取一个元素（注意此方法是战斗中用的，非战斗功能勿用）
     * @param arr 数组
     * @returns {any} 随机出来的结果
     */
     public static randomArraySeed(arr:Array<any>):any {
        if(!arr || arr.length < 1){
            return null;
        }
        var index:number = this.limitIntegerBattle(0, arr.length - 1);
        return arr[index];
    }

    /**
     * 在一个数组中随机获取一个元素（不按随机数种子来）
     * @param arr 数组
     * @returns {any} 随机出来的结果
     */
    public static randomArray(arr:Array<any>):any {
        var index:number = Math.floor(Math.random() * arr.length);
        return arr[index];
    }

    /**
     * 获取一个区间的随机数（不按随机数种子来）
     * @param $from 最小值
     * @param $end 最大值
     * @returns {number}
     */
    public static limit2($from:number, $end:number):number {
        $from = Math.min($from, $end);
        $end = Math.max($from, $end);
        var range:number = $end - $from;
        return $from + Math.random() * range;
    }
}