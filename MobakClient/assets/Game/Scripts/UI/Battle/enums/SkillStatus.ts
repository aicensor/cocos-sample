export enum SkillStatus{
    None=0,
    Casting=1,  //施法中(前摇)
    Running=2,  //执行中
    WaitingClickAttackBtn = 3, // while attackSkillTypeNode in Normal skillBtn is active
    ControllingBullet = 4,
}