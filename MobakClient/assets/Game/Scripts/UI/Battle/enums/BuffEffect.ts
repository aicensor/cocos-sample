export enum BuffEffect{
    None = 0,
    Stun = 1, //眩晕 不能移动、不能攻击、暂停动画
    Invincible=2,  //无敌   免疫所有伤害,但不能免疫控制效果。 例如,无敌期间依然可以被击飞、减速、眩晕等等
    Fly,  //击飞  不能移动、不能攻击、不切换动画、暂停动画
    Repel,  //击退  不能移动、不能攻击、不切换动画、暂停动画
    Disp,   //位移 不能移动、不能攻击
    Dodge, //闪避 
    Flash, //闪现 
    TuiKai,  //推开
    Dece,  //减速
    AddSpeed,  //加速
    Stealth,  //隐身
    Petrified,  //石化
    Treatment,  //治疗   
    Frost,  //冰冻
    HuiCheng, //回城
    ZiDong, //ai自动 
    Burning,  //燃烧
    ControlFree,  //免控
    FollowCaster,
    RechargeSkill,
    LiftCamera, // this effect is for Skill that has fly animation
    ShowSpecialEffect,
    ReduceSkillCoolDown,
    ChangeMoveAni,
    Silence,
}