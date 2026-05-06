export enum TriggerType{
    None = 0,
    SkillCast=1,  //技能释放时
    SkillCastSwayAfter, //技能释放前摇后
    SkillHit, //技能命中时
    UseSportsItem,   //使用竞技道具时
}