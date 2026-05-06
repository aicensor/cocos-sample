import { Vec3 } from "cc";
import { CharacterDefine } from "../../../../Data/CharacterDefine";
import { Creature } from "../../Enities/Creature";
import { Spawn } from "../../SpawnMon/Spawn";
import { IStateRecord } from "../IStateRecord";

export class SpawnRecord implements IStateRecord{
    
    public idx:number=0;
    public isStartRefreshMon:boolean;  //是否开始刷怪
    public lastFrameId:number;  //上次刷怪帧数
    public lastWaveNum:number;  //上次刷怪波数
    public templateMonsterBirthPosition: Vec3;  //模板生物出生位置
    public templateMonsterBirthRotation: Vec3;  //模板生物出生方向
    
    /**
     * 记录状态
     */
    record(data: Spawn): void {
        this.idx = data.idx;
        this.isStartRefreshMon = data.isStartRefreshMon;
        this.lastFrameId = data.lastFrameId;
        this.lastWaveNum = data.lastWaveNum;
        this.templateMonsterBirthPosition = data.templateMonsterBirthPosition;
        this.templateMonsterBirthRotation = data.templateMonsterBirthRotation;
    }

}