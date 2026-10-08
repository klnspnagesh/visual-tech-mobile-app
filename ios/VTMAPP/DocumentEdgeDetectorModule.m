#import <React/RCTBridgeModule.h>

@interface RCT_EXTERN_MODULE(DocumentEdgeDetector, NSObject)

RCT_EXTERN_METHOD(detectAndCrop:(NSString *)imagePath
                  resolve:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

RCT_EXTERN_METHOD(detectQuad:(NSString *)imagePath
                  viewAspect:(double)viewAspect
                  resolve:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

RCT_EXTERN_METHOD(cropToQuad:(NSString *)imagePath
                  corners:(NSArray *)corners
                  viewAspect:(double)viewAspect
                  resolve:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

@end
