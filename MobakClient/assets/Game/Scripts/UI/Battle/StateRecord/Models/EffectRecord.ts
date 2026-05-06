import { Vec3 } from "cc";
import { BuffEffect } from "../../enums/BuffEffect";
import { Effect } from "../../Models/Effect";
import { IStateRecord } from "../IStateRecord";
import { BuffRecord } from "./BuffRecord";

export class EffectRecord implements IStateRecord{

    public buffID:number;
    public buffEffect:BuffEffect;


    record(data: Effect): void {
        if(data.buff){
            this.buffID = data.buff.BuffID;
        }
        this.buffEffect = data.buffEffect;
    }


}