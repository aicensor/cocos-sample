/**
 * 检测类型
 */
export enum DetectionType{
    Enemy=0,  //敌方
    Friendly, //友方
    NoSelfFriendly,  //除自己外的友方
    All,  //全部
    NoSelfAll,  //除自己外的全部
}