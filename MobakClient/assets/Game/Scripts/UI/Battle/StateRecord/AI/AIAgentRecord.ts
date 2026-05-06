import { AIAgent } from "../../AI/AIAgent";
import { AIBase } from "../../AI/AIBase";
import { IStateRecord } from "../IStateRecord";
import { AIBaseRecord } from "./AIBaseRecord";

export class AIAgentRecord implements IStateRecord{

    public ai:AIBaseRecord;

    /**
     * 记录状态
     */
    record(data: AIAgent): void {
        this.ai = new AIBaseRecord();
        this.ai.record(data.ai);
    }

}