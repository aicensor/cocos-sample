import { Vec3 } from "cc";
import Decimal from "decimal.js";
import { HashMap } from "../../../../../Scripts/Utils/HashMap";

/**
 * 反序列化类型转换
 */
export class DeseTypeConve{

    /**
     * 转换Vec3
     * @param oldVec3 需要转换的Vec3
     * @param newVec3 反序列化出来的Vec3
     * @returns 
     */
    public static conveVec3(oldVec3:Vec3, deseVec3:Vec3):Vec3{
        if(!deseVec3){
            return oldVec3;
        }
        if(!oldVec3){
            oldVec3 = new Vec3();
        }
        oldVec3.set(deseVec3)
        return oldVec3;
    }

    /**
     * 转换Vec3集合
     * @param oldVec3List 需要转换的Vec3集合
     * @param deseVec3List 反序列化出来的Vec3集合
     * @returns 
     */
    public static conveVec3List(oldVec3List:Array<Vec3>, deseVec3List:Array<Vec3>):Array<Vec3>{
        oldVec3List = [];
        if(deseVec3List){
            for(let deseVec3 of deseVec3List){
                oldVec3List.push(new Vec3(deseVec3));
            }
        }
        return oldVec3List;
    }

    /**
     * 转换Decimal
     * @param deseDecimal 反序列化出来的Decimal
     * @returns 
     */
    public static conveDecimal(deseDecimal:Decimal):Decimal{
        if(!deseDecimal){
            return deseDecimal;
        }
        return new Decimal(deseDecimal);
    }


    /**
     * 转换HashMap
     * @param deseHashMap 反序列化出来的HashMap
     */
    public static conveHashMap(deseHashMap:HashMap):HashMap{
        if(!deseHashMap){
            return deseHashMap;
        }
        let hashMap = new HashMap();
        hashMap.data = deseHashMap.map;
        return hashMap;
    }

    /**
     * 转换Date
     * @param deseDate 反序列化出来的Date
     */
     public static conveDate(deseDate:Date):Date{
        if(!deseDate){
            return deseDate;
        }
        let date = new Date(deseDate);
        return date;
    }
}