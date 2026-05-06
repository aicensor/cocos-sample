import { TeamType2 } from "../enums/TeamType2";
import proto from "../../../../Proto/proto.js";
import { CharacterDefine } from "../../../Data/CharacterDefine";
import { Attributes } from "../Attribute/Attributes";

export class CharacterStateBackupsVo{
    public entityId: number;  //实体id
    public teamType2: TeamType2; //队伍类型
    public user: proto.Message.NUser = null;
    public characterDefine: CharacterDefine;  //角色配置

    constructor(entityId: number, teamType2: TeamType2, user: proto.Message.NUser, cDefine: CharacterDefine){
        this.entityId = entityId;
        this.teamType2 = teamType2;

        user.unLockCharacters = null;
        user.bag = null;
        this.user = user;

        this.characterDefine = new CharacterDefine();
        this.characterDefine.Avatar = cDefine.Avatar;
    }
}