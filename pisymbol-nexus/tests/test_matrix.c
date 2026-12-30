#include <assert.h>
#include <stdio.h>
#include "../c/matrix.c"
int main(void){
  double a[]={4,7,2,6};
  for(int i=0;i<4;i++){A[i]=a[i];B[i]=i+1;}
  for(int op=1;op<=20;op++) assert(run(op,op==11?1:2,2,2,2,2)==0);
  run(7,2,2,0,0,0); assert(F(answer-10)<1e-9);
  run(3,2,2,2,2,0); assert(W[0]==25 && W[3]==28);
  A[0]=1;A[1]=2;A[2]=2;A[3]=4; assert(run(6,2,2,0,0,0)==2);
  assert(run(12,1,2,0,0,0)==1);
  puts("native tests passed");
}
