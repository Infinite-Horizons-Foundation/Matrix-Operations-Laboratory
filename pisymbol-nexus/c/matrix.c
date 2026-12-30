/* Matrix engine. Every step stores a snapshot of the working matrix. */
#define N 10
#define CAP 200000
#define F(x) __builtin_fabs(x)
double A[N*N], B[N*N], W[2*N*N], trace[CAP], info[CAP/4*5/4], answer;
static int R, C, steps, used;
int rows(void){return R;} int cols(void){return C;}
double *pa(void){return A;} double *pb(void){return B;} double *pt(void){return trace;}
double *pi(void){return info;} double result(void){return answer;}
/* info record: kind, i, j, k, value. kind 1 cell, 2 swap, 3 scale, 4 eliminate */
static void rec(int kind,int i,int j,int k,double v){
  if(used+R*C>CAP || steps*5+5>(int)(sizeof info/sizeof *info)) return;
  double *p=info+steps*5; p[0]=kind;p[1]=i;p[2]=j;p[3]=k;p[4]=v;
  for(int n=0;n<R*C;n++) trace[used++]=W[n];
  steps++;
}
static void shape(int r,int c){R=r;C=c;for(int n=0;n<r*c;n++)W[n]=0;}
static void set(int i,int j,int k,double v){W[i*C+j]=v;rec(1,i,j,k,v);}
/* Gaussian elimination with partial pivoting over the first `lim` columns */
static int reduce(int lim,int reduced,double *det){
  double max=0; int rank=0;
  for(int i=0;i<R;i++)for(int j=0;j<lim;j++) if(F(W[i*C+j])>max) max=F(W[i*C+j]);
  double tol=max*(R>lim?R:lim)*1e-14;
  for(int col=0;col<lim && rank<R;col++){
    int p=rank;
    for(int i=rank+1;i<R;i++) if(F(W[i*C+col])>F(W[p*C+col])) p=i;
    if(F(W[p*C+col])<=tol){for(int i=rank;i<R;i++)W[i*C+col]=0; continue;}
    if(p!=rank){
      for(int j=0;j<C;j++){double t=W[p*C+j];W[p*C+j]=W[rank*C+j];W[rank*C+j]=t;}
      if(det)*det=-*det;
      rec(2,rank,col,p,0);
    }
    double v=W[rank*C+col];
    if(det)*det*=v;
    if(reduced){for(int j=0;j<C;j++)W[rank*C+j]/=v; W[rank*C+col]=1; rec(3,rank,col,rank,v);}
    for(int i=reduced?0:rank+1;i<R;i++){
      double f=W[i*C+col]/W[rank*C+col];
      if(i==rank||f==0) continue;
      for(int j=0;j<C;j++)W[i*C+j]-=f*W[rank*C+j];
      W[i*C+col]=0; rec(4,i,col,rank,f);
    }
    rank++;
  }
  return rank;
}
/* returns 0 ok, 1 bad dimensions, 2 singular, 3 non-finite, 4 bad input */
int run(int op,int r,int c,int r2,int c2,double s){
  steps=used=0; answer=0;
  if(r<1||r>N||c<1||c>N) return 1;
  int sq=op==6||op==7||(op>=12&&op<=18);
  if(sq&&r!=c) return 1;
  if((op==1||op==2)&&(r!=r2||c!=c2)) return 1;
  if(op==3&&(c!=r2||c2<1||c2>N||r2>N)) return 1;
  if(op==11&&r!=1) return 1;
  if(op!=9&&op!=10) for(int n=0;n<r*c;n++) if(!__builtin_isfinite(A[n])) return 4;
  if(op<=3) for(int n=0;n<r2*c2;n++) if(!__builtin_isfinite(B[n])) return 4;
  if(!__builtin_isfinite(s)) return 4;
  if(op==1||op==2||op==4){shape(r,c);for(int i=0;i<r;i++)for(int j=0;j<c;j++){int n=i*c+j;
    set(i,j,0,op==1?A[n]+B[n]:op==2?A[n]-B[n]:s*A[n]);}}
  else if(op==3){shape(r,c2);for(int i=0;i<r;i++)for(int j=0;j<c2;j++)for(int k=0;k<c;k++)
    set(i,j,k,W[i*c2+j]+A[i*c+k]*B[k*c2+j]);}
  else if(op==5){shape(c,r);for(int i=0;i<r;i++)for(int j=0;j<c;j++)set(j,i,0,A[i*c+j]);}
  else if(op==6){shape(r,2*r);for(int i=0;i<r;i++){for(int j=0;j<r;j++)W[i*C+j]=A[i*r+j];W[i*C+r+i]=1;}
    rec(0,0,0,0,0);
    if(reduce(r,1,0)<r) return 2;
    for(int n=0;n<2*r*r;n++) if(!__builtin_isfinite(W[n])) return 3;
    for(int i=0;i<r;i++)for(int j=0;j<r;j++)W[i*r+j]=W[i*2*r+r+j];
    C=r; rec(0,0,0,0,0);}
  else if(op==7||op==8||op==19||op==20){shape(r,c);for(int n=0;n<r*c;n++)W[n]=A[n];
    rec(0,0,0,0,0); double d=1; int k=reduce(c,op==20,op==7?&d:0);
    answer=op==7?(k<r?0:d):k;}
  else if(op>=9&&op<=11){int n=op==11?c:r,m=op==10?c:n;shape(n,m);rec(0,0,0,0,0);
    for(int i=0;i<n;i++)for(int j=0;j<m;j++)if(op==10||i==j)set(i,j,0,op==9?1:op==10?0:A[i]);}
  else if(op==12||op==13){shape(r,c);for(int n=0;n<r*c;n++)W[n]=A[n];
    for(int i=0;i<r;i++){int j=op==12?i:r-1-i;answer+=A[i*c+j];rec(1,i,j,0,answer);}}
  else if(op==14||op==15){shape(r,c);for(int i=0;i<r;i++)for(int j=0;j<c;j++)
    set(i,j,0,(op==14?j>=i:j<=i)?A[i*c+j]:0);}
  else if(op==16||op==17){shape(r,c);for(int n=0;n<r*c;n++)W[n]=A[n];answer=1;
    for(int i=0;i<r&&answer;i++)for(int j=i;j<c&&answer;j++){
      double x=A[i*c+j],y=(op==16?1:-1)*A[j*c+i];
      answer=F(x-y)<=1e-9*(F(x)>1?F(x):1); rec(1,i,j,0,answer);}}
  else if(op==18){
    int e=(int)s; if(s!=e||e<0||e>10) return 4;
    double P[N*N],T[N*N]; shape(r,r);
    for(int i=0;i<r;i++)W[i*r+i]=1; rec(0,0,0,0,0);
    for(int k=1;k<=e;k++){for(int n=0;n<r*r;n++)P[n]=W[n];
      for(int i=0;i<r;i++)for(int j=0;j<r;j++){double v=0;for(int q=0;q<r;q++)v+=P[i*r+q]*A[q*r+j];T[i*r+j]=v;}
      for(int i=0;i<r;i++)for(int j=0;j<r;j++)set(i,j,k,T[i*r+j]);}}
  else return 4;
  for(int n=0;n<R*C;n++) if(!__builtin_isfinite(W[n])) return 3;
  if(!__builtin_isfinite(answer)) return 3;
  if(!steps) rec(0,0,0,0,0);
  return 0;
}
int count(void){return steps;}
