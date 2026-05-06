/**
 * 处理帧结果
 */
export enum HandlerFrameResult{
    NoFrameData=0,  //无帧数据   AAA AAA AA
    NotRepeatFrame,  //不能重复执行帧 AAAA AAA AAA
    Success   //执行成功            AAAA
}