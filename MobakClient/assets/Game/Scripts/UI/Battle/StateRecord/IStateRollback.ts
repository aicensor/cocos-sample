/**
 * 状态回滚接口
 */
 export interface IStateRollback{

    /**
     * 回滚状态
     */
    rollback(data:any):void;
}